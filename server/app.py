"""Serves the built site and handles the contact form.

- Static: sites.json maps hostnames to what they get: "site" (the built Astro site) or "placeholder"
  (server/placeholder/index.html), picked per request by the Host header.
- POST /api/contact: validates the form and emails it to Amanda through the Gmail API (gmail_sender.py).

Dev:  python server/app.py   (Astro's dev server proxies /api to this on :8080)
Prod: gunicorn, see the Dockerfile.
"""
import json
import logging
import os
import re
import threading
import time
from collections import defaultdict, deque
from email.utils import formataddr
from pathlib import Path

from flask import Flask, Response, abort, jsonify, redirect, request, send_from_directory
from werkzeug.middleware.proxy_fix import ProxyFix

from config import ROOT, NotConfigured, load_config
from gmail_sender import send_email as gmail_send, token_path

log = logging.getLogger("contact")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

SITE_DIR = Path(os.environ.get("SITE_DIR", ROOT / "_site"))
PLACEHOLDER_DIR = Path(__file__).resolve().parent / "placeholder"
SITES_JSON = Path(os.environ.get("SITES_JSON", ROOT / "sites.json"))

app = Flask(__name__)
# Behind the host's nginx: trust one hop of X-Forwarded-* so request.remote_addr is the visitor
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_host=1, x_proto=1)


# ---------- Sites ----------
def load_sites_json() -> dict:
	return json.loads(SITES_JSON.read_text(encoding="utf-8"))


SITES_CONFIG = load_sites_json() if SITES_JSON.exists() else {"sites": []}
SITES = SITES_CONFIG["sites"]
ORIGIN = SITES_CONFIG.get("origin", "https://amandasebringlcsw.com")
HOSTS = {host.lower(): site for site in SITES for host in site["hosts"]}


def site_for_request() -> dict | None:
	host = request.host.split(":")[0].lower()
	# Unknown hosts (localhost, the raw IP, ...) get the first entry, which is the placeholder
	return HOSTS.get(host) or (SITES[0] if SITES else None)


def indexable(site: dict | None) -> bool:
	return site is None or site.get("indexable", True)


@app.get("/robots.txt")
def robots():
	site = site_for_request()
	if indexable(site):
		lines = ["User-agent: *", "Allow: /"]
		if site and site["serve"] == "site":
			lines.append(f"Sitemap: {ORIGIN}/sitemap-index.xml")
	else:
		lines = ["User-agent: *", "Disallow: /"]
	return Response("\n".join(lines) + "\n", mimetype="text/plain")


@app.after_request
def keep_unlisted_sites_out_of_search(response):
	# "indexable": false in sites.json (the wip. site): belt and braces with robots.txt, since a header also covers direct links
	if not indexable(site_for_request()):
		response.headers["X-Robots-Tag"] = "noindex, nofollow"
	return response


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def serve_site(path: str):
	site = site_for_request()
	if site is None:
		abort(404)
	if site["serve"] == "placeholder":
		response = send_from_directory(PLACEHOLDER_DIR, "index.html")
		response.headers["Cache-Control"] = "no-cache"
		return response
	root = SITE_DIR
	if path == "" or path.endswith("/"):
		path += "index.html"
	elif not (root / path).is_file() and (root / path).is_dir():
		return redirect("/" + path + "/", 301)  # Astro is built with trailingSlash: always
	if (root / path).is_file():
		response = send_from_directory(root, path)
	elif (root / "404.html").is_file():
		response = send_from_directory(root, "404.html")
		response.status_code = 404
	else:
		abort(404)
	# Pages must revalidate so a new deploy shows up right away; hashed assets under _astro/ are immutable
	if path.startswith("_astro/"):
		response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
	elif path.endswith(".html"):
		response.headers["Cache-Control"] = "no-cache"
	return response


# ---------- Contact form ----------
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
FIELDS = [  # (form key, label, required, max length)
	("contact-reason", "Reason for contact", False, 50),
	("first-name", "First name", True, 100),
	("last-name", "Last name", True, 100),
	("email", "Email", True, 200),
	("phone", "Phone number", True, 50),
	("preferred-contact", "Preferred method of contact", False, 20),
	("reaching-out-for", "Reaching out for", False, 20),
	("relationship", "Relationship to the individual", False, 200),
	("reason", "Reason for reaching out", False, 1500),
]

UNAVAILABLE_MESSAGE = "The contact form isn't available right now. Please try again later."

_hits: dict[str, deque] = defaultdict(deque)
_hits_lock = threading.Lock()


def rate_limited(ip: str, limit: int) -> bool:
	now = time.time()
	with _hits_lock:
		window = _hits[ip]
		while window and now - window[0] > 3600:
			window.popleft()
		if len(window) >= limit:
			return True
		window.append(now)
		return False


def clean(value) -> str:
	return str(value or "").replace("\r", "").strip()


def send_contact_email(config, values: dict[str, str], site_name: str) -> str:
	"""Email the form to Amanda and return the Gmail message ID."""
	full_name = f"{values['first-name']} {values['last-name']}".replace("\n", " ")
	lines = [f"{label}: {values[key]}" for key, label, _, _ in FIELDS if values[key] and key != "reason"]
	body = "\n".join(lines) + f"\n\n{FIELDS[-1][1]}:\n{values['reason']}\n\n(sent from {site_name})"
	return gmail_send(
		to=config.contact.to_addr,
		# No names or details in the subject: subjects are not protected the way the body is
		subject="New website contact form message",
		body=body,
		sender=formataddr(("Website contact form", config.contact.from_addr)),
		reply_to=formataddr((full_name, values["email"])),
	)


@app.post("/api/contact")
def contact():
	data = request.get_json(silent=True)
	if not isinstance(data, dict):
		return jsonify(error="Invalid request"), 400
	if clean(data.get("website")):  # honeypot: pretend it worked
		return jsonify(ok=True)

	values = {}
	for key, label, required, max_len in FIELDS:
		value = clean(data.get(key))
		if required and not value:
			return jsonify(error=f"{label} is required"), 400
		if len(value) > max_len:
			return jsonify(error=f"{label} is too long"), 400
		values[key] = value
	if not EMAIL_RE.match(values["email"]) or "\n" in values["email"]:
		return jsonify(error="Email is not valid"), 400

	try:
		config = load_config()
	except NotConfigured as error:
		log.warning("Contact form unavailable: %s", error)
		return jsonify(error=UNAVAILABLE_MESSAGE), 503
	if rate_limited(request.remote_addr or "unknown", config.contact.rate_limit_per_hour):
		return jsonify(error="Too many messages, please try again later."), 429
	try:
		message_id = send_contact_email(config, values, request.host)
	except NotConfigured as error:
		log.warning("Contact form unavailable: %s", error)
		return jsonify(error=UNAVAILABLE_MESSAGE), 503
	except Exception as error:
		# Only the error type and HTTP status: never the message, recipients or token (HIPAA)
		status = getattr(getattr(error, "resp", None), "status", "n/a")
		log.error("Failed to send contact email: %s (status %s)", type(error).__name__, status)
		return jsonify(error="Sorry, something went wrong sending your message. Please try again in a bit."), 502
	log.info("Contact form sent, Gmail message %s", message_id)
	return jsonify(ok=True)


def email_problem() -> str | None:
	"""Why the contact form can't send right now, or None if it's ready."""
	try:
		load_config()
	except NotConfigured as error:
		return str(error)
	if not Path(token_path()).is_file():
		return f"Gmail token not found at {token_path()}"
	return None


# Email being unset is not fatal: the site keeps serving and the form says it's unavailable
_problem = email_problem()
if _problem:
	log.warning("Email is not set up, the contact form will be unavailable: %s", _problem)


@app.get("/api/health")
def health():
	return jsonify(ok=True, email=email_problem() is None)


if __name__ == "__main__":
	app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8080)), debug=True)

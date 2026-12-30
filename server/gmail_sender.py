"""Send email through the Gmail API using a saved OAuth token (see scripts/generate_token.py)."""
import base64
import os
from email.message import EmailMessage
from pathlib import Path

from config import NotConfigured

SCOPES = ["https://www.googleapis.com/auth/gmail.send"]
DEFAULT_TOKEN_PATH = "/run/secrets/gmail_token.json"
# Where the token lives when running outside Docker (the same secrets/ folder the compose file mounts)
LOCAL_TOKEN_PATH = Path(__file__).resolve().parent.parent / "secrets" / "gmail_token.json"


def token_path():
	configured = os.environ.get("GMAIL_TOKEN_PATH")
	if configured:
		return configured
	return DEFAULT_TOKEN_PATH if Path(DEFAULT_TOKEN_PATH).exists() else str(LOCAL_TOKEN_PATH)


def send_email(to, subject, body, sender=None, reply_to=None):
	"""Send a plain text email and return the Gmail message ID. Raises NotConfigured if email isn't set up."""
	path = token_path()
	if not Path(path).is_file():
		raise NotConfigured(f"Gmail token not found at {path}")
	try:
		# Imported here so the site still runs if the Google packages aren't installed
		from google.oauth2.credentials import Credentials
		from googleapiclient.discovery import build
	except ImportError as error:
		raise NotConfigured(f"Google API packages are not installed ({error})") from error

	try:
		creds = Credentials.from_authorized_user_file(path, SCOPES)
	except (ValueError, KeyError) as error:
		raise NotConfigured("Gmail token file is not valid") from error

	msg = EmailMessage()
	msg["To"] = to
	msg["Subject"] = subject
	if sender:
		msg["From"] = sender
	if reply_to:
		msg["Reply-To"] = reply_to
	msg.set_content(body)
	raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()

	# A new client per call, because the underlying HTTP object is not thread safe.
	with build("gmail", "v1", credentials=creds) as service:
		result = service.users().messages().send(userId="me", body={"raw": raw}).execute()
	return result["id"]

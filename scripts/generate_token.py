"""Run on your own computer: sign in once, save a token, optionally copy it to a server."""
import argparse
import os
import shlex
import subprocess
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = ["https://www.googleapis.com/auth/gmail.send"]


def create_token(client_secret, out):
	flow = InstalledAppFlow.from_client_secrets_file(client_secret, SCOPES)
	creds = flow.run_local_server(port=0, prompt="consent")
	if not creds.refresh_token:
		raise SystemExit("No refresh token returned. Nothing was saved.")
	Path(out).parent.mkdir(parents=True, exist_ok=True)
	fd = os.open(out, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
	with os.fdopen(fd, "w") as f:
		f.write(creds.to_json())
	print(f"Saved token to {out}")


def copy_token(out, host, remote_path):
	path = shlex.quote(remote_path)
	folder = shlex.quote(os.path.dirname(remote_path) or ".")
	# "cat >" rewrites the file in place, so a running container's file mount sees the new token.
	command = f"umask 077 && mkdir -p {folder} && cat > {path} && chmod 600 {path}"
	subprocess.run(["ssh", host, command], input=Path(out).read_bytes(), check=True)
	print(f"Copied token to {host}:{remote_path}")


def main():
	parser = argparse.ArgumentParser(description=__doc__)
	parser.add_argument("--client-secret", default="client_secret.json")
	parser.add_argument("--out", default="secrets/gmail_token.json")
	parser.add_argument("--host", help="SSH target, for example dillerm@lethani")
	parser.add_argument("--remote-path", help="Token file path on the server")
	parser.add_argument("--copy-only", action="store_true", help="Copy an existing token")
	args = parser.parse_args()

	if bool(args.host) != bool(args.remote_path):
		parser.error("--host and --remote-path must be used together")
	if args.remote_path and args.remote_path.startswith("~"):
		parser.error("Use a full path, or one relative to the remote home folder (no ~)")
	if args.copy_only and not args.host:
		parser.error("--copy-only needs --host and --remote-path")

	if not args.copy_only:
		create_token(args.client_secret, args.out)
	if args.host:
		copy_token(args.out, args.host, args.remote_path)


if __name__ == "__main__":
	main()

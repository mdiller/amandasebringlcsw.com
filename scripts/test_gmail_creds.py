"""Check that a token works. Sends nothing unless --to is given."""
import argparse
import os
import sys
from pathlib import Path

# gmail_sender.py lives in server/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))

from google.auth.exceptions import RefreshError
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials

from gmail_sender import SCOPES, send_email


def main():
	parser = argparse.ArgumentParser(description=__doc__)
	parser.add_argument("--token", default="secrets/gmail_token.json")
	parser.add_argument("--to", help="Also send a test email to this address")
	args = parser.parse_args()

	creds = Credentials.from_authorized_user_file(args.token, SCOPES)
	try:
		creds.refresh(Request())
	except RefreshError as error:
		raise SystemExit(f"FAIL: Google rejected the token: {error}")
	print("OK: the token refreshes.")

	if args.to:
		os.environ["GMAIL_TOKEN_PATH"] = args.token
		message_id = send_email(args.to, "Gmail API test", "This is a test message.")
		print(f"OK: sent message {message_id}")


if __name__ == "__main__":
	main()

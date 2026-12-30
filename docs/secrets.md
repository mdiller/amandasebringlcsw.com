# Secrets and private files

Everything private lives in two places, and none of it is ever committed or built into the Docker image
(`.gitignore` and `.dockerignore` both exclude these):

- `secrets/` in the repo root: the files the **server** needs. docker-compose mounts this whole folder read-only
  at `/run/secrets` in the container. Copy it to the server by hand (not through git).
- `client_secret.json` in the repo root: only needed on a **developer's PC**, to create the Gmail token. It never
  goes to the server.

If a file below is missing the site still starts; only the contact form is affected and it tells visitors it's
unavailable. `GET /api/health` returns `email: false` while email isn't ready, and the server logs the reason.

## Files

| File | Lives on | Needed by |
|---|---|---|
| `secrets/config.json` | dev PC and server | the server (contact form addresses) |
| `secrets/gmail_token.json` | dev PC and server | the server (sending email) |
| `client_secret.json` | dev PC only | `scripts/generate_token.py` |

### `secrets/config.json`

Where it comes from: you write it. Copy `config.example.json` (committed, no real values) to
`secrets/config.json`.

```json
{
	"contact": {
		"from": "noreply@example.com",
		"to": "amanda@example.com",
		"rate_limit_per_hour": 5
	}
}
```

- `contact.from`: the Google Workspace mailbox the Gmail token belongs to, or one of its aliases. Gmail sends as
  the signed-in mailbox, so any other address is rewritten or rejected.
- `contact.to`: where contact-form submissions are delivered. Use your own address while testing.
- `contact.rate_limit_per_hour`: optional, default 5, per visitor IP.

It's re-read on every submission, so edits take effect without a restart. Read by `server/config.py`
(override the path with the `CONFIG_PATH` environment variable).

### `secrets/gmail_token.json`

Where it comes from: generated once by signing in as the sending mailbox, with `scripts/generate_token.py`. It's
an OAuth token for that one mailbox with only the `gmail.send` scope: it can send mail as that address, and
can't read the mailbox. It holds a refresh token, so treat it like a password.

What's in it: Google's standard authorized-user JSON (`token`, `refresh_token`, `client_id`, `client_secret`,
`scopes`, `expiry`, ...). Don't edit it by hand.

How to make and install it (Git Bash on Windows, full steps in the README):

```bash
python scripts/generate_token.py                  # sign in, writes secrets/gmail_token.json (mode 600)
python scripts/test_gmail_creds.py                # checks it refreshes, sends nothing
python scripts/generate_token.py --copy-only --host dillerm@lethani --remote-path /full/path/to/app/secrets/gmail_token.json
```

Read by `server/gmail_sender.py` (override the path with `GMAIL_TOKEN_PATH`). In Docker it's at
`/run/secrets/gmail_token.json`; running locally the server looks in `secrets/gmail_token.json`.

If it stops working (`email: false` in `/api/health`, or Google rejecting the token):
- The mailbox's password was changed, or access was revoked at myaccount.google.com. Generate a new token.
- The Google Cloud OAuth app is in "Testing" mode, where refresh tokens expire after 7 days. Set the app's user
  type to Internal (Workspace) so they don't.

### `client_secret.json`

Where it comes from: Google Cloud Console. In a project owned by the Workspace, enable the Gmail API, then
create credentials: OAuth client ID, application type "Desktop app", and download the JSON.

What it is: the identity of the OAuth app (client ID and client secret). It isn't a login for the mailbox, but
keep it private anyway.

Used only by `scripts/generate_token.py` on a PC. It stays in the repo root (not in `secrets/`) so it's never
mounted into the container, because the server doesn't need it: the token file already carries what's needed
to refresh itself.

## Rules

- Never commit these, paste them into chat, or put them in the image. `git status` should never show them.
- Logs must not contain recipients, subjects, message bodies or token contents. The server logs only the Gmail
  message ID, or an error type and HTTP status.
- This project keeps `config.json` in `secrets/` instead of the repo root (the usual default), so that one
  mounted folder holds everything the server needs.

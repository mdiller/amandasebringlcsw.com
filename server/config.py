"""Typed loader for secrets/config.json (the secrets/ folder is mounted into the container, see docs/secrets.md).

Email credentials are not in here: they live in the Gmail OAuth token file (see gmail_sender.py).
"""
import json
import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class NotConfigured(Exception):
	"""Email isn't set up (missing or invalid config file / Gmail token). The site itself keeps working."""


@dataclass(frozen=True)
class ContactConfig:
	from_addr: str  # the Workspace mailbox the Gmail token belongs to (or one of its aliases)
	to_addr: str  # where contact-form submissions are delivered
	rate_limit_per_hour: int = 5  # per client IP


@dataclass(frozen=True)
class Config:
	contact: ContactConfig


def load_config() -> Config:
	path = Path(os.environ.get("CONFIG_PATH", ROOT / "secrets" / "config.json"))
	try:
		contact = json.loads(path.read_text(encoding="utf-8"))["contact"]
		return Config(
			contact=ContactConfig(
				from_addr=contact["from"],
				to_addr=contact["to"],
				rate_limit_per_hour=int(contact.get("rate_limit_per_hour", 5)),
			),
		)
	except OSError as error:  # missing, or Docker made a folder in its place because the file didn't exist on the host
		raise NotConfigured(f"{path} not found or unreadable") from error
	except (ValueError, KeyError, TypeError) as error:
		raise NotConfigured(f"{path} is invalid or missing contact.from / contact.to") from error

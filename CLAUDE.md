# Amanda Sebring, LCSW website

Astro static site (`src/`) plus a small Flask server (`server/`) that serves it and sends the contact form
email through the Gmail API. Deployed with Docker Compose behind the host's nginx. See `README.md` for
commands and how the pieces fit together.

- **Secrets and private files:** see [docs/secrets.md](docs/secrets.md) for every secret file, where it comes
  from and what goes in it. They live in `secrets/` (git-ignored); never read, print or commit them.
- Indentation is tabs, except YAML.
- Site hostnames and what each one serves (placeholder vs full site) are set in `sites.json`.
- Don't run Docker commands; deployment is done by hand on the server.

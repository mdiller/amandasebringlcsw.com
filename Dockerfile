# Stage 1: build the Astro site (sites.json's "settings" decides whether it includes the settings panel)
FROM node:22-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN PUBLIC_SETTINGS=$(node -p "require('./sites.json').settings") npx astro build

# Stage 2: Flask app (gunicorn) that serves the built site / placeholder and handles /api/contact
FROM python:3.12-slim
WORKDIR /app
COPY server/requirements.txt server/requirements.txt
RUN pip install --no-cache-dir -r server/requirements.txt
COPY server/ server/
COPY sites.json .
COPY --from=build /src/_site /app/site
ENV SITE_DIR=/app/site SITES_JSON=/app/sites.json CONFIG_PATH=/run/secrets/config.json
EXPOSE 8080
# One worker with threads: the contact form's rate limiter is in-memory
CMD ["gunicorn", "--chdir", "/app/server", "--workers", "1", "--threads", "4", "--bind", "0.0.0.0:8080", "--access-logfile", "-", "app:app"]

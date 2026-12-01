# Deployment

English (default) | [简体中文](README_zh.md)

## Web server package (recommended)

This branch is web-only. The Electron framework and desktop packaging have been removed.

Build the deployable package from the project root:

```bash
npm run web:build
```

Output:

- `dist-web/` — ready-to-upload directory
- `dist-web.zip` — compressed package for the server

The package contains only:

- `frontend/dist` — built static site
- `backend/dist` — compiled Express API
- `backend/templates/BOL_template.pdf` — BOL template
- `backend/node_modules` — production dependencies only
- start scripts and short READMEs

No Electron runtime, no `electron-builder`, no desktop installer.

### Run on the server

Requirements: Node.js 18+.

Linux / macOS:

```bash
cd dist-web
PORT=5174 ./start.sh
```

Windows:

```bat
cd dist-web
start.bat
```

Open `http://<server-ip>:5174`. Login: `admin` / `admin`.

### Configuration

Edit `dist-web/backend/.env` or set environment variables before starting:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5174` | Listening port |
| `CORS_ORIGIN` | `http://localhost:5174` | Allowed browser origin; set to your real domain in production |
| `BOL_TEMPLATE_PATH` | `templates/BOL_template.pdf` | Template path, relative to `backend/` |
| `LOGIN_DB_PATH` | `data/logins.json` | Login records, relative to `backend/` |
| `AUTH_USER` / `AUTH_PASSWORD` | `admin` / `admin` | Login credentials |

For public access, put Nginx / Caddy in front for HTTPS and proxy `/` to this Node service. The backend already serves the frontend and `/api` on the same port.

## Other build modes

If you only want raw build outputs without the deploy package:

```bash
npm run build
```

- Frontend static site: `dist/` with `index.html` at the root (ready to upload)
- Also kept in `frontend/dist/`
- Backend: `backend/dist/` (keep `backend/templates/BOL_template.pdf`)

Development mode:

```bash
./scripts/dev.sh
# Frontend http://localhost:5174
# Backend  http://localhost:3004
```

The app has no database, no external API and needs no internet access at runtime. PDFs are processed in memory.

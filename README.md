# HireSure - Verified Recruitment Offer Network

```
hiresure/
├── backend/            Express API + SQLite (JWT auth, risk engine, audit ledger)
│   ├── server.js
│   ├── package.json
│   └── scripts/ensure-build.js
├── frontend/           React (Vite) UI
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/            pages/, views/, components/, styles.css
├── package.json        convenience scripts
└── README.md
```

## Run (needs Node.js 18+)
```bash
npm run install:all     # installs backend + frontend dependencies
npm start               # builds the frontend once, then serves everything at http://localhost:3000
```

## Development (hot reload)
```bash
npm run dev:backend     # API on http://localhost:3000
npm run dev:frontend    # UI on  http://localhost:5173 (proxies /api to the backend)
```
Rebuild the UI after editing `frontend/src`: `npm run build`

## Demo accounts (password `Demo@123`, admin `Admin@123`)
| Role | Email |
|---|---|
| Candidate | priya@hiresure.local |
| HR (Infyra Systems) | riya@infyra.com |
| Company (TechNova) | hr@technova.com |
| Admin | admin@hiresure.local (Admin@123) |

New candidate account? Click **Load sample data** on Home.
Reset everything: stop the server, delete `backend/hiresure.db` and `backend/uploads`, start again.

Optional env (backend): `JWT_SECRET`, `PORT`, `K_ANON` (min group size for dashboard, default 3).

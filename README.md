# Expense Tracker

A small personal-finance dashboard built with Next.js 14, TypeScript, and
Tailwind CSS. All data lives in your browser via `localStorage` — there is
no backend, no account, and nothing leaves your device.

## ⚠️ Disclaimer

**This is a personal proof-of-concept built for learning and portfolio
purposes.** It is provided **"AS IS"**, without warranty of any kind, express
or implied. It has not been audited for security, correctness, accessibility,
or fitness for any particular purpose.

- Do **not** use this project in production.
- Do **not** use it to store real financial, personal, or regulated data.
- The author accepts **no liability** for any losses, damages, or
  consequences (financial, legal, or otherwise) arising from use of this
  code or anything derived from it.

If you fork, copy, or build on this code, you do so at your own risk. See
[`LICENSE`](./LICENSE) for the full legal terms.

This project is a personal side-project and is **not affiliated with, endorsed
by, or representative of any employer (past or present)**.

## What's here

The `main` branch contains the base app: dashboard, expense list, charts,
add/edit/delete flows, category breakdown.

Three feature branches explore different approaches to the same "data export"
feature, from minimal to ambitious:

| Branch | Approach |
| --- | --- |
| `feature-data-export-v1` | Minimal: one button on the dashboard that downloads a CSV |
| `feature-data-export-v2` | Advanced local: modal with format picker (CSV/JSON/PDF), filters, preview, custom filename |
| `feature-data-export-v3` | Cloud-style hub: templates, simulated integrations (Sheets, Dropbox, Notion, Slack, …), scheduled backups, share links + QR, history |

Versions 2 and 3 are intentionally over-built relative to v1 to compare
trade-offs between simplicity and feature surface.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run build       # production build
```

## Tech

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- Recharts (dashboard charts)
- `localStorage` for persistence

## License

[MIT](./LICENSE) — do anything you want, but the disclaimer above still
applies.

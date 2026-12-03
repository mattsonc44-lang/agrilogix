# Agri Logix

Farm management platform: field activity logging, grain cart / scale tracking,
equipment service records and farm planning, for multiple farms per organization.

- **Frontend:** React 18, bundled by esbuild into `public/bundle.js` (no framework, inline styles).
- **Data:** Firebase Realtime Database over REST (`src/core/firebase.js`) + Firebase Auth.
- **Server:** Netlify Functions in `netlify/functions/` (AI parsing via Claude, invite email).
- **Hosting:** Netlify — builds on every push to the deployed branch.

## Day-to-day

```bash
npm install          # once
npm run dev          # rebuilds public/bundle.js on every save
npm run check        # lint + tests + build — run this before pushing
```

To view the app locally, serve `public/` (e.g. `npx serve public`). You'll also need a
`public/config.js` (Netlify generates it at build time; it is git-ignored):

```js
window.__FIREBASE_API_KEY__ = "…"; window.__ADMIN_UID__ = "…"; window.__STRIPE_KEY__ = "";
```

`public/bundle.js` is a build output and is **not** committed — Netlify builds it.

## Where things live

| Path | What it is |
|---|---|
| `src/App.jsx` | App shell: login/session, tenant + farm selection, module switching (URL hash) |
| `src/core/` | Shared logic. **`config.js` holds the Firebase URL, module list, prices and roles.** |
| `src/core/authGuard.js` | Silently refreshes expired Firebase tokens and retries the request |
| `src/modules/<name>/index.jsx` | One file per product module (see below) |
| `src/auth/`, `src/onboarding/`, `src/admin/` | Login, first-run wizard/terms, admin & org panels |
| `netlify/functions/` | Serverless endpoints — **every file here is deployed as an endpoint** |
| `netlify/lib/` | Code shared by functions: `config.js` (models, DB URL), `auth-check.js` |
| `scripts/nightly-backup.mjs` | Nightly Firebase → Google Drive backup (GitHub Actions) |

| Module id | Name | Firebase path |
|---|---|---|
| `fieldlog` | AgriField | `tenants/{id}/fieldlog` |
| `agriScale` | AgriScale | `tenants/{id}/agriScale` |
| `serviceLog` | AgriService | `tenants/{id}/serviceLog` |
| `agriPlan` | AgriPlan | `tenants/{id}/[farms/{farmId}/]agriPlan` |

User profiles live at `users/{uid}` (with `tenantId`); org data at `tenants/{tenantId}/…`.

### Module layout (`fieldlog` — the pattern for splitting the others)

```
src/modules/fieldlog/
  index.jsx          FieldLogModule: state, data loading/saving, which view is shown
  components/        one React component per file (views, modals, cards)
    forms/           the per-activity forms (Seeding, Spraying, Scouting, …)
  constants.js       crop lists, activity types, chemical reference data
  chemicalsDb.js     the built-in chemical label database
  geo.js             shapefile / GeoJSON / KML import, legal-description → boundary
  reports.js         printable report HTML
  theme.js, utils.js
```

`agriScale` follows the same layout, plus `components/tabs/` (one file per tab: Scale,
Bins, Fields, Market, Comm, Report) and `components/modals/`. Its `index.jsx` keeps all
state and save logic and passes each tab exactly the values it uses as props.

`serviceLog` uses `components/views/` (one per tab), `components/modals/`, and
`components/ui.jsx` for the shared form pieces (`Mo` modal, `Fg`/`Fi`/`Fs`/`Fr` fields).

`agriPlan` is split the same way: `components/views/` (farm-wide screens), `components/field/`
(the field page and its tabs), `components/modals/`, plus `calc.js` (profit math),
`rotation.js` (rotation rules and eligibility), `planYear.js` (writing next year's plan),
`storage.js` (local cache and sync), `print.js`.

AgriPlan's screens: **Overview** (`OverviewView`), **Fields** (`FieldsTable` → `FieldDetail`
with Summary / Crops / Costs tabs), **Crop Plan** (`CropPlanGrid`, plus `HistoryView`) and
**Budget** (`BudgetView`, plus `FarmHarvestView`). Settings and imports are in the ⚙ menu
(`components/Menu.jsx`), CSV/print in the ⋯ menu.
Values the main component refreshes on every render (the farm's rates, crop list, APH data…)
live on the shared `ps` object in `planState.js`.

**Farm-specific data:** everything built for Flat Acre Farms / Via Terra is in
`src/modules/agriPlan/farmData/flatAcre.js`. Its history, prices and default costs are used
only by Flat Acre's own two farms (`usesFlatAcreData(tenantId, farmId)` → `ps.flatAcreData`);
every other account — and any new farm added under Flat Acre's account — starts blank.
The AgriService "Import Maintenance History" button (Mattson Bros' equipment workbook,
`public/mattsonMaintenanceData.json`) shows only for an organization named Mattson Bros.

## Common changes

- **Change the Claude model** used by the server: `netlify/lib/config.js` → `MODELS`.
- **Change the Firebase database:** `src/core/config.js` (browser) and `netlify/lib/config.js` (server).
- **Add a Netlify function:** new file in `netlify/functions/`; start with
  `const { checkAuth } = require("../lib/auth-check");` and reject when `auth.error` is set.
- **Add a module:** add it to `MODULES` in `src/core/config.js`, create
  `src/modules/<id>/index.jsx`, and render it in `src/App.jsx`.
- Pure logic (calculations, parsing) belongs in `src/core/*.js` with a `*.test.js` next to it.

## Environment variables (Netlify)

| Name | Used by |
|---|---|
| `FIREBASE_API_KEY` | browser (via `config.js`) and `auth-check` |
| `ANTHROPIC_KEY` | AI functions (server only) |
| `ADMIN_UID`, `STRIPE_KEY` | browser |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` | `send-invite` |

GitHub secrets for the nightly backup: `FIREBASE_DB_SECRET`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `DRIVE_FOLDER_ID`.

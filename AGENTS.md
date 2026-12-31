# ApartCheck Agent Notes

## Workspace

- npm workspaces: `client/` is React/Vite; `server/` is Express/Mongoose. Production Express serves `client/dist` and the SPA fallback from one origin.
- Node must be `>=22.12.0`; use the root lockfile with `npm ci`.
- Client styling uses the Duna-inspired token system: `client/src/styles/duna.css` is a verbatim, Prettier-ignored copy of the reference CSS (do not edit it; use its `--duna-*` roles). `global.css` starts with a type-role registry, so layout rules never set fonts. Only Inter 400/500 is loaded, as the documented fallback for the licensed GT America. `client/DESIGN.md` records the system.
- Server feature modules own model, Zod schema, service, controller, and routes. Mount resource routes through `createProtectedApiRouter()` so authentication and forced-password checks cannot be bypassed.

## Environment

- Local MongoDB must be a replica set; bootstrap and user/unit invariants use transactions. Tests start their own one-node `MongoMemoryReplSet`.
- npm workspace scripts run with `server/` as cwd. For normal local development, copy the root template to `server/.env`, not root `.env`: `cp .env.example server/.env`.
- Required server values: `MONGODB_URI`, `JWT_SECRET` (32+ chars), and `APP_BASE_URL`. Local development uses bounded in-memory image storage when Cloudinary values are blank; production requires the three Cloudinary server credentials `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the deployment secret store. Ticket Evidence uploads remain authenticated and server-mediated. Keep `TRUST_PROXY_HOPS=0` locally; Render sets it to `1`.
- Quick manual stack without local Mongo: run `PORT=3301 npm run dev:e2e -w server`, then `VITE_API_TARGET=http://127.0.0.1:3301 npm run dev -w client -- --host 0.0.0.0`. Data is ephemeral.

## Verification

- Run the gates in `.github/workflows/ci.yml` in order, one at a time. `npm run verify:release` tests the release in `render.yaml`.
- Run browser suites through `npm run test:e2e` and `npm run test:a11y`; plain `npx playwright test` skips their port, temp-space, and teardown checks. If port `3000` is taken, set `E2E_SERVER_PORT=3301` instead of stopping its owner. Add new specs to `client/package.json` to include them reliably in CI; pass a path after `--` to run one before that.
- Components send mutations with `useAction` and `ActionButton`, read with `useRead`, load protected images with `useProtectedImage`, and open dialogs with `Modal` or `ConfirmDialog`. Browser specs import from `client/e2e/support/fixtures.ts`. `npm run lint` catches the usual ways to break these, not every one. In `eslint.config.js`, a later entry's options replace earlier ones for the same rule and files, so add a `no-restricted-*` selector or import to the entry that already applies.
- `npm run typecheck` checks Society, Unit, User, and Asset responses against `contracts/api.d.ts`.
- Focus one test by its path in the workspace. `npm run test -w server -- tests/integration/ticket-evidence.test.ts` covers `ticket-evidence-writes.ts`, which owns evidence commit and cleanup. `npm exec -w client -- vitest run src/styles/scope.test.tsx` checks that a feature stylesheet, print rules aside, stays inside its `.<feature>-page` root.

## Invariants

- Product UI supports one society, but every resource query must include authenticated `societyId`; isolation tests create a second society directly.
- Roles are exactly `admin`, `resident`, `technician`. Asset categories are exactly `lift`, `plumbing`, `electrical`.
- Browser code never reads JWTs. Sessions use an HttpOnly cookie; password reset, disable, and recovery increment `tokenVersion`.
- Ticket responses also use named envelopes, but `contracts/` does not type them. Errors use `{ error: { code, message, fieldErrors?, requestId } }`.
- Temporary passwords may appear only in creation/reset/recovery responses and one UI handoff; never persist them in query/mutation cache, storage, logs, or models.
- Unknown, archived, malformed-ID, and cross-society QR lookups must remain indistinguishable `404` responses.
- Ticket Evidence queries must include authenticated `societyId` and `ticketId`; provider IDs never authorize access. Only the assigned Technician can upload or remove active evidence during assigned/in-progress work. Submission seals an immutable evidence set; sealed photos have no ordinary deletion path. Authorized evidence reads stream same-origin image bytes with `private, no-store`; Cloudinary signed URLs remain internal adapter details and never enter Ticket/browser cache state or persisted DTOs. Limits are 8 MiB per photo, five active photos per Ticket, and 40 MiB per request.

## Scope And Operations

- The deployed scope includes society setup, units, users, assets, QR lookup, role-gated views, and the Phase 2 Ticket lifecycle with completion photo evidence and immutable attempts. Vendors, costs, PDFs, comments, richer uploads/media, SLAs, notifications, analytics, integrations, and multi-Society administration remain deferred.
- `render.yaml` deploys one web service. Atlas/Render provisioning, Cloudinary credential setup, and public URL/browser verification remain manual; do not claim live photo delivery or deployment verification until README curl and browser checks pass.

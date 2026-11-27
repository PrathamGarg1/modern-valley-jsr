# House No. 78 PG — Live Availability Portal & Flex Sign Board Studio

A mobile-first live PG availability website, password-protected `/admin` dashboard, and 1:1 print-ready vector Flex Sign Board PDF studio for **House No. 78, Modern Valley, Khanpur, Near Chandigarh University (CU)**.

## Features

- **Public Live Availability Page (`/`)**:
  - Instant mobile landing page when students or parents scan the QR code on the front-gate flex board.
  - Shows live Boys PG & Girls PG bed counts, room types (Single / Double / Triple, AC / Cooler / Non-AC), monthly rent, refundable security deposit, amenities, and Google Maps directions.
  - One-tap Click-to-Call (`7986988970`, `9646103945`) and pre-filled WhatsApp inquiry buttons.
- **Flex Sign Board Studio & Vector PDF Exporter (`/board`)**:
  - Generates true 1:1 physical-scale vector PDFs (`3 ft × 2 ft`, `4 ft × 3 ft`, `2 ft × 3 ft`, and `A3`) with crisp vector QR codes (Error Correction Level H) ready for any Indian flex print shop.
  - Includes 3 research-backed high-visibility outdoor signage color schemes (`Classic Signal`, `Campus Trust`, `High-Vis Street`) and optional flex eyelet/grommet marks.
  - Automatically encodes the live website URL into the QR code.
- **Owner Admin Portal (`/admin`)**:
  - Protected by an owner password read from the `ADMIN_PASSWORD` environment variable (`HttpOnly`, `SameSite=Strict` session cookies backed by PostgreSQL).
  - One-tap bed count steppers (`-` / `+`), overall status switcher (`Available`, `Limited`, `Full`), announcement banner, room CRUD, and property/sign-board detail editor.

## Local Development

```bash
npm install
ADMIN_PASSWORD="your-strong-password" npm run dev
```

- When `DATABASE_URL` is not set, the app automatically runs an in-memory PostgreSQL instance via `@electric-sql/pglite` seeded from `migrations/001_init.sql`.
- When `DATABASE_URL` is provided in production, `npm run build` applies `migrations/*.sql` automatically via `scripts/migrate.mjs`.

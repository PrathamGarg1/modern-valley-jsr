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

## Deploy Free Forever on GitHub + Vercel + Neon Postgres

1. **Push this project to your GitHub account** (e.g. `modern-valley-pg`).
2. **Import on [Vercel](https://vercel.com/new)** (Hobby Free tier):
   - Pick a clean, permanent project name (for example `house78-pg` → gives you `https://house78-pg.vercel.app` free forever).
3. **Add a Free Postgres Database** (so `/admin` updates persist permanently):
   - Inside your Vercel project → **Storage** → **Create Database** → choose **Neon Postgres** (Free tier).
   - Vercel automatically injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
4. **Set your Admin Password**:
   - Inside your Vercel project → **Settings → Environment Variables** → add `ADMIN_PASSWORD` with your chosen strong password.
5. **Redeploy once** (the build automatically runs `migrations/001_init.sql` to create tables and seed rooms).
6. **Download your final Flex Print PDF**:
   - Open `https://<your-project>.vercel.app/board` — the QR code will already point to your permanent Vercel URL! Click **Download Print-Ready PDF** and send it to your flex printer.

## Local Development

```bash
npm install
ADMIN_PASSWORD="your-strong-password" npm run dev
```

When `DATABASE_URL` / `POSTGRES_URL` is not set locally, the app automatically runs an in-memory PostgreSQL instance via `@electric-sql/pglite` seeded from `migrations/001_init.sql`.

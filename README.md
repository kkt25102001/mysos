# Smart Emergency QR

A production-ready, privacy-first QR emergency contact management platform for vehicle owners, built with Next.js (App Router), TypeScript, Tailwind CSS, SQLite / Cloudflare D1, `qrcode`, `bcryptjs`, `jspdf`, and Lucide React.

## Key Features
- **Zero Paid APIs & Zero Payment Gateways**: Local `qrcode` SVG/PNG generation, `jspdf` A5 printable sticker export, manual UPI & Cash verification, and internal scan logs.
- **Public Website (10 Pages)**: Home (`/`), About Us (`/about`), How It Works (`/how-it-works`), Pricing Plans (`/pricing`), Contact Us (`/contact`), FAQ (`/faq`), Privacy Policy (`/privacy`), Terms & Conditions (`/terms`), Customer Login (`/login`), and Customer Registration (`/register`).
- **Dynamic Permanent QR System**: Non-sequential random QR IDs (e.g. `KT48291`) pointing to `/e/[qrUid]`. Editing phone numbers or vehicle info updates the profile without changing the QR code.
- **Customer Dashboard (`/dashboard`)**: Multi-vehicle support enforced by purchased plan (`BASIC`, `PREMIUM`, `FAMILY`), priority emergency contacts (1–5), live QR preview, PNG & PDF sticker downloads, privacy visibility toggles, order/UPI reference submission, scan history, and account deletion.
- **Public Emergency Profile (`/e/[qrUid]`)**: No login required, mobile-first emergency card with 1-tap `tel:` Call & WhatsApp buttons, optional digit masking, emergency disclaimer, internal scan logging, and damaged QR reporting.
- **Admin Console (`/admin`)**: Secure admin login (`/admin/login`), 9-metric analytics, customer search/edit/block/CSV export, manual payment verification & order approval (auto-activating QRs), QR activate/deactivate/regenerate/print, and live editors for pricing plans, website settings, FAQs, and coupons.

## Local Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Update `AUTH_SECRET` and default admin credentials in `.env.local`.

3. **Run SQLite database migrations**:
   ```bash
   npm run db:migrate
   ```
   *(The app also auto-initializes `.data/smart_emergency_qr.db` on first boot if needed.)*

4. **Start development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
   - Customer Login: `/login`
   - Admin Login: `/admin/login` (default credentials defined in `.env.example` — change immediately in production!)

5. **Run verification & smoke tests**:
   ```bash
   npm run typecheck
   npm run build
   npm run test:e2e
   ```

## Cloudflare Pages / Workers + D1 Deployment Instructions

1. **Create a Cloudflare D1 database**:
   ```bash
   npx wrangler d1 create smart-emergency-qr-db
   ```
   Copy the returned `database_id` into `wrangler.toml`.

2. **Apply D1 migrations remotely**:
   ```bash
   npx wrangler d1 migrations apply smart-emergency-qr-db --remote
   ```

3. **Configure secrets on Cloudflare**:
   ```bash
   npx wrangler secret put AUTH_SECRET
   npx wrangler secret put ADMIN_DEFAULT_PASSWORD
   ```
   Set `NEXT_PUBLIC_APP_URL` to your production domain (e.g. `https://yourdomain.com`).

4. **Build & deploy with OpenNext Cloudflare**:
   ```bash
   npx @opennextjs/cloudflare build
   npx wrangler deploy
   ```
   Ensure your Cloudflare Worker entry attaches `env.DB` to `globalThis.__D1_DB__` (or `process.env.DB`) so `src/lib/db.ts` routes all queries directly to Cloudflare D1.

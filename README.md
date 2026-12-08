# MedCare — Medical Store Management System

A full-stack **Online Pharmacy E-Commerce Website & Admin Pharmacy Management Platform** built with **React, Tailwind CSS, Node.js, Express, and MongoDB/Mongoose** (plus a zero-config **Local JSON Persistence Fallback** for immediate local execution without a running MongoDB daemon).

---

## Core Architecture & Features

### 1. Customer E-Commerce Storefront (`/`)
- **Homepage**: Hero banner, category grid, featured medicines, special offers, best-selling products, recently added items, verified reviews, and pharmacy contact desk.
- **Catalog & Search**: Search by medicine name, generic salt, brand, or manufacturer; filter by category, price range, Rx/OTC status, and stock availability; sort by price, discount, newest, or popularity.
- **Cart & Wishlist**: Real-time stock clamping (never exceeds available non-expired stock), GST-inclusive subtotal, discount savings, dynamic delivery fee calculation, and wishlist save/move-to-cart.
- **Prescription Upload**: Upload JPG, PNG, WEBP, or PDF prescriptions. All prescriptions require **manual pharmacist verification** before Rx orders can be confirmed or dispatched.
- **Checkout & Payments**: Delivery form + saved addresses, COD / UPI / Debit-Credit Card / Razorpay payment workflow with HMAC-SHA256 signature verification & webhook support.
- **Order Tracking & Invoices**: Live 6-stage fulfillment timeline, FEFO batch allocation visibility, order cancellation with automatic stock restoration, and downloadable **GST PDF Tax Invoices**.
- **Verified Reviews & Account**: Profile management, password change, saved addresses, support tickets/complaints, and verified-purchaser-only product reviews.

### 2. Admin Pharmacy Dashboard (`/admin`)
- **Overview Analytics**: Revenue, orders, customers, medicines, low-stock, out-of-stock, expired batches, pending Rx reviews, 6-month revenue chart, and best-selling medicines.
- **Medicine & Batch Management**: Full CRUD with image upload, MRP/selling price/discount auto-calculation, GST %, minimum stock alert thresholds, and batch expiry tracking.
- **FEFO Inventory & Expiry Safeguards**: Automatic First-Expiry-First-Out (FEFO) batch allocation, strict blocking of expired medicines from sale, expired batch write-off, and stock-in/out audit ledger.
- **Order & Prescription Control**: Status workflow (`Pending` -> `Confirmed` -> `Processing` -> `Shipped` -> `Out for Delivery` -> `Delivered` / `Cancelled` / `Refunded`), strict pharmacist Rx gate before dispatch, and invoice generation.
- **Customers, Categories & Suppliers**: Customer directory, account block/unblock, complaint resolution, category image management, wholesale supplier directory, purchase stock-in, and balance payment tracking.
- **Reports & Exports**: Generate & download **PDF** or **Excel (`.xlsx`)** for all 9 reports (`daily-sales`, `weekly-sales`, `monthly-sales`, `yearly-sales`, `inventory`, `expiry`, `purchase`, `customer`, `profit-revenue`).
- **Store Settings & Audit Logs**: Store branding/logo, GSTIN, Drug License #, delivery fees, payment toggles, and admin action audit logs.

---

## Default Demo Credentials (Seeded on Boot)

| Role | Email | Password |
|---|---|---|
| **Admin / Pharmacist** | `admin@medcare.in` | `Admin@MedCare2026` |
| **Customer** | `priya@example.com` | `Customer@123` |

---

## Step-by-Step Installation & Setup

### Prerequisites
- **Node.js** v18+ (verified on v26.14.0)
- **MongoDB** (optional — set `DB_MODE=local` in `.env` for instant zero-setup local persistence in `backend/data/`, or `DB_MODE=mongodb` with a running MongoDB instance)

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` to set `JWT_SECRET`, `DB_MODE` (`local` or `mongodb`), `MONGO_URI`, and optional keys for Razorpay, Cloudinary, and Nodemailer SMTP.

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Seed Initial Pharmacy Data (Optional — also auto-seeds on server boot)
```bash
npm run seed
```

### 4. Run in Development
Open two terminals:
```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

### 5. Build & Run Single-Origin Production Server
```bash
npm run build:frontend
npm run start:backend
```
Visit **http://localhost:5000** — Express serves both the REST API (`/api/*`) and the compiled React SPA.

### 6. Run Automated Integration Tests
```bash
npm test
```

---

## External Integrations Configuration

- **Razorpay (India Payments)**: Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `.env`. When unset, the app runs a local HMAC-SHA256 signed sandbox flow so checkout and stock workflows remain 100% testable.
- **Cloudinary**: Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. When unset, uploaded images and prescriptions are securely stored in `backend/uploads/`.
- **Nodemailer**: Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`. When unset, emails are recorded to `backend/data/email_outbox.json`.

---

## GitHub Upload Instructions

```bash
git init
git add .
git commit -m "feat: complete MedCare Medical Store Management System"
git branch -M main
git remote add origin https://github.com/<your-username>/medcare-pharmacy.git
git push -u origin main
```

*(Ensure `.env`, `node_modules/`, `backend/data/*.json`, and `backend/uploads/*` are ignored in `.gitignore` before pushing.)*

---

## Deployment Instructions

### Option A: Render / Railway / VPS (Single Node Service)
1. Provision a MongoDB Atlas cluster and copy the connection string.
2. Set environment variables on your host:
   - `NODE_ENV=production`
   - `DB_MODE=mongodb`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `CLIENT_URL=https://<your-domain>`
3. Build command:
   ```bash
   npm run install:all && npm run build:frontend
   ```
4. Start command:
   ```bash
   npm run start:backend
   ```

### Option B: Vercel (Frontend + Serverless API)
1. Import this repository into Vercel and set **Root Directory** to the repository root (`.`), not `frontend/` or `backend/`. Select **Other** as the Framework Preset. The checked-in `vercel.json` configures the frontend build, static output, API function, and SPA routing.
2. Add these environment variables in **Project Settings → Environment Variables**:
   - `DB_MODE=mongodb`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret-at-least-32-characters>`
   - `ADMIN_PASSWORD=<unique-strong-admin-password>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for persistent medicine, category, store, and prescription uploads
   - `CLIENT_URL=https://<your-vercel-site-domain>`
   - Configure payment and email credentials if those integrations are enabled.
3. Trigger a deploy. Vercel builds `frontend/dist` and routes `/api/*` to the Express function. No separate API host is required.

Vercel functions are stateless: the local JSON store and local uploads are temporary, so the Vercel API requires MongoDB and Cloudinary for persistent data. Uploads are capped at 3 MB on Vercel to stay below its default 4.5 MB function request limit. Vercel Hobby includes function usage within its quotas; MongoDB and Cloudinary have separate plans and limits.

Vercel Hobby is limited to personal, non-commercial use. This pharmacy app handles prescription and customer health data; use demo data only unless your deployment plan and data handling have been reviewed. Vercel's terms require written approval before hosting HIPAA-protected health information.

If the build reports `Missing script: install:all`, verify the Vercel Root Directory is the repository root and redeploy the latest commit; the `install:all` script is defined in the root `package.json`. The npm `Unknown env config "cache-dir"` warning is unrelated to the build command; remove any custom `NPM_CONFIG_CACHE_DIR` / `cache-dir` setting from the Vercel project environment if present. It is not configured in this repository.

### Rollback Procedure
- Revert to the previous release tag or commit (`git checkout <previous-tag>`) and re-run `npm run build:frontend && npm run start:backend`.
- Restore MongoDB snapshot or `backend/data/` backup prior to deployment.

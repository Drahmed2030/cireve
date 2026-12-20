# CIREVE (`cireve.com`) — V1 Master Architecture & Build Specification

> **For:** Claude Code / OpenBot Instinct (Local Build on Mac — $0 Infrastructure Cost)
> **Owner:** Dr. Ahmed Osman (`Drahmed2030`)
> **Category:** Ultra-Luxury Zero-PII Private Occasion & Maison Seal Platform (Sister brand to TALARIVE)

---

## 1. Product Vision & Positioning

**CIREVE** (*Cire* = Royal Wax Seal + *Rêve* = Dream) is an ultra-luxury, zero-server, zero-PII digital **Maison Seal & Private Occasion Folio** built for the world's finest bridal and milestone-occasion houses.

It unites **6 non-competing luxury verticals** that serve the exact same bride, groom, and private client — turning every valuation, fitting, trial, or custom formula into a tamper-proof digital keepsake card while letting partner houses quietly refer clients to each other with **0% commission and zero ads**.

### Flagship V1 Launch Stars (Prominent on Landing & Studio)
1. **Fine Jewelry & Gold Maisons (`jewelry`):**
   - Transparent Valuation, Trade-In (البدل), & Provenance Seal: old gold weight, karat, stone deduction, live daily buying rate (set once by owner each morning), new piece gold + making charge + VAT, net difference, timestamp, and QR recall seal.
   - *Policy note:* Displays the Maison's own transparent math only (supports separate buy/sell or trade-in modes per house policy; provides no religious/legal ruling).
2. **Luxury Salons & Bridal Couture (`salon` & `couture`):**
   - **Luxury Salon Mode:** Bridal hair/makeup trial agreement (realistic expectation note, price, duration, complimentary adjustment window, client 1-tap approval) + **PIN-locked Salon Formula Vault** (dye/color formulas stay strictly on the salon's device, never exported to client links).
   - **Bridal Couture & Evening Gowns Mode:** Measurements, Fitting 1 / 2 / 3 schedule, alteration notes, fabric/veil notes, pickup date & deposit clarity.

### 4 Ready-to-Use Occasion Templates (1-Tap inside "Other Occasion Maisons")
3. **Bespoke Menswear & Luxury Suits (`suits`):** Measurements, fabric mill code, lapel/monogram specs, fitting dates, final delivery.
4. **Niche & Bespoke Perfumery (`perfume`):** Custom wedding scent formula, top/heart/base notes, bottle engraving text, refill recall code.
5. **Luxury Limousine, Chauffeur & Floral Decor (`limousine`):** Vehicle model, agreed floral/ribbon decor, pickup route & exact schedule, deposit & insurance terms.
6. **Fine Accessories & Watches (`accessories`):** Authenticity/sizing/engraving/care record & warranty reminder.

---

## 2. Viral Growth & Client Delight Features

- **The Quiet Atelier Circle (دائرة التوصية الصامتة):**
  - Each Maison can optionally configure 1–2 curated partner Maisons in its city (e.g., a luxury gold house recommending a partner bridal salon, or a bridal couture atelier recommending a partner niche perfumer).
  - Renders as a whisper-quiet, Cartier-style invitation footer on the card (*"Completing your occasion? Private consultation at [Partner Maison]"*). Zero ads, zero marketplace clutter, 0% commission.
- **One Private Occasion Folio (`Same-Origin Local Vault`):**
  - Every Maison issues its card as a self-contained link: `https://cireve.com/p#<compressed-payload>`.
  - Because `#fragment` data never leaves the browser to any server, CIREVE achieves **true Zero-PII**.
  - Whenever a bride/client opens cards from different Maisons on `cireve.com`, the app automatically saves and organizes them into **one unified Private Occasion Folio** in her browser's `IndexedDB`, grouped by category, with a calm **Pre-Occasion Care Ritual Countdown** (e.g., 14 days before: gloss touch-up; 3 days before: ultrasonic jewelry polish & pickup).
- **True "Hide Price" Sharing:**
  - Clients can share a card with family/friends with **"Hide Price"** toggled ON.
  - **CRITICAL:** This generates a brand-new share link/image with all price, valuation, deposit, and financial fields **physically stripped from the payload** (never hidden with CSS).

---

## 3. Non-Negotiable Security, Privacy & UX Rules

1. **Ed25519 Tamper-Proof Maison Seal (Zero Server):**
   - On first setup, each Maison generates a local Ed25519 keypair via the browser's native **Web Crypto API** (`crypto.subtle`) stored in local IndexedDB (with exportable backup key).
   - Every issued card payload is cryptographically signed with the Maison's private key and carries its public key fingerprint.
   - When the client opens `cireve.com/p#...`, the app verifies the signature client-side and displays a luminous **"Sealed by [Maison Name]"** badge. Any manual edit to karat, weight, price, or agreement terms immediately breaks the seal and shows an unverified warning.
2. **Strict Bridal Photo Privacy (Critical for Saudi/GCC & Global):**
   - Before/after trial photos in Salon/Couture modes are compressed locally and stored **exclusively on the local device (`IndexedDB`)**.
   - Shareable URLs (`cireve.com/p#...`) **NEVER** embed client photos by default — they carry structured text, specs, timestamps, and seal signatures only.
3. **Separated PIN-Locked Salon Formula Vault:**
   - Dye/chemical formulas and internal stylist notes live in a separate local IndexedDB store behind a 4-digit Maison PIN and are **never serialized** into client-facing cards.
4. **Beating Safari iOS 7-Day Storage Eviction:**
   - Ship as a full **PWA** (`manifest.webmanifest` + service worker for offline viewing).
   - Include a 1-tap **"Save Card as High-Res Image / Print PDF"** button on every card.
   - Include a 1-tap **"Export Backup (.cireve)"** & **"Import Backup (.cireve)"** for the client's Folio and the Maison's Vault.
   - After a client saves her first card on iOS Safari, show a subtle, elegant prompt: *"Add your Private Folio to your Home Screen to keep it permanently."*
5. **High-Contrast Readability Under Bright Jewelry-Store Spotlights:**
   - Use the sculpted luminous champagne-gold & subtle neon glow as **refined framing, emblem, and seal accents** on the hero and card borders.
   - Keep sensitive numbers (karat, weight, net price, fitting dates, deposit) on **ultra-crisp, high-contrast surfaces** (`Warm Alabaster #F6F3EE` with `Deep Espresso #1B1917` text, or high-contrast `Obsidian #0D0C0B` with `Pure Ivory #FAF8F5` text — toggleable Day/Evening Luxury themes).

---

## 4. Visual Identity & Bilingual Architecture

- **Brand Name:** `CIREVE` (`cireve.com`)
- **Logo:** Sculpted luminous champagne-gold royal wax-seal diamond medallion + bespoke luxury serif wordmark.
- **Color Palette:**
  - Midnight Obsidian (Hero / Evening Mode): `#0D0C0B`
  - Warm Alabaster (Daylight Card Surface): `#F6F3EE`
  - Deep Espresso (Primary Ink): `#1B1917`
  - Sculpted Champagne Gold / Luminous Accent: `#D4AF6A` (with refined `#E8C988` luminous glow)
  - Burnished Copper (Secondary Accent): `#B86B43`
  - Verified Seal Sage: `#4E6B5C`
- **Typography:**
  - English Display: `Cormorant Garamond` or `Playfair Display`
  - English UI / Numbers (tabular-nums): `Inter`
  - Arabic Display & UI: `IBM Plex Sans Arabic` / `Amiri` (for luxury headings)
- **Full Bilingual Support:** Seamless **Arabic (RTL)** & **English (LTR)** toggle across Landing, Maison Studio, Card Viewer, and Private Occasion Folio.

---

## 5. Technical Stack & File Architecture ($0 Cost)

- **Framework:** Vite + React 19 + TypeScript + Tailwind CSS
- **Hosting:** Cloudflare Pages (`cireve.com`), 100% static assets, zero backend, zero paid APIs.
- **Core Libraries (lightweight, zero lock-in):**
  - Native `Web Crypto API` (Ed25519 signing/verification; fallback to ECDSA P-256 if an older browser lacks Ed25519)
  - `idb-keyval` or lightweight native `IndexedDB` wrapper (Folio + Maison Vault + Formula Vault)
  - `lz-string` (URL-safe `#fragment` compression)
  - `qrcode` (client-side QR generation for receipts/cards)
  - `html-to-image` (high-res PNG card export)
  - `lucide-react` (minimalist fine-line icons)

### Core Routes / Views
1. `/` — **Ultra-Luxury Brand Showcase & Live Interactive Preview** (showcases the sculpted CIREVE seal, live interactive sample cards for Gold & Bridal Salon, Quiet Atelier Circle explanation, and 1-click "Launch Maison Studio" + "Open My Folio").
2. `/studio` — **Maison Studio (B2B Workbench):**
   - Pick Maison template (2 flagship stars featured + 4 occasion templates 1 tap away).
   - Configure Maison profile (name, city, daily gold rate for jewelry, optional Quiet Atelier Circle partner).
   - Issue a cryptographically signed card in 20 seconds -> generates QR code, WhatsApp share link, "Hide Price" link, and downloadable PNG/PDF.
   - PIN-locked **Formula & Client Records Vault** (local IndexedDB + `.cireve` backup).
3. `/p#<payload>` — **Verified Luxury Seal Card Viewer (Client View):**
   - Verifies Ed25519 signature immediately -> displays luminous Verified Seal badge.
   - Auto-saves card into client's local `IndexedDB` Private Occasion Folio.
   - Shows Quiet Atelier Circle partner invitation (if enabled), 1-tap "Share Without Price", "Save Image/PDF", and "View Full Occasion Folio".
4. `/folio` — **The Private Occasion Folio (Bride/Groom View):**
   - Displays all collected cards from every Maison in one serene, categorized luxury timeline + Pre-Occasion Care Ritual countdown + `.cireve` backup/restore + PWA install prompt.

---

## 6. Build & Verification Checklist for Claude Code / OpenBot Instinct

1. Scaffold clean Vite + React + TypeScript + Tailwind project in a new repo (`Drahmed2030/cireve`).
2. Implement schema-driven template engine (`src/schemas/templates.ts`) covering all 6 luxury verticals with complete Arabic & English labels and realistic luxury demo presets.
3. Implement `src/lib/crypto.ts` (Ed25519 with ECDSA P-256 fallback), `src/lib/payload.ts` (compression + strict field stripping for `hidePrice: true` + zero-photo URL enforcement), and `src/lib/vault.ts` (IndexedDB for Folio, Maison Profile, and PIN-protected Formula Vault + `.cireve` export/import).
4. Build the 4 core views (`/`, `/studio`, `/p`, `/folio`) with museum-grade luxury polish, subtle champagne-gold luminous accents, high-contrast tabular numbers, and flawless RTL/LTR switching.
5. Add PWA manifest + offline service worker + PNG/PDF export + QR code rendering.
6. Write unit tests verifying:
   - Card signing & tamper detection (modifying 1 digit breaks verification).
   - `hidePrice: true` physically removes all financial fields from the encoded URL string.
   - Salon formulas and local photos never appear in encoded share URLs.
   - Round-trip `.cireve` backup export/import.
7. Run `npm test && npm run build` and verify zero TypeScript/build errors.
8. Deploy preview to Cloudflare Pages (`wrangler pages deploy dist --project-name cireve`).

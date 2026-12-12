# UniPlug — The Campus Plug Marketplace

The premier peer-to-peer campus marketplace where university students and local community members can discover, buy, and sell everyday essentials, textbooks, laptops, hostel furniture, and products from verified sellers.

Features a full reviews & ratings system, universal account architecture, and distinct separated public, dashboard, and administrative experiences. Inspired by familiar African and global e-commerce shopping patterns (Kilimall, Jumia, AliExpress), designed specifically with university campus safety and direct peer trading in mind.

---

## 1. Key Technologies

- **Frontend & App Framework:** Next.js (App Router) with React 19 & TypeScript
- **Styling & Design System:** Tailwind CSS with custom campus color palette
- **Iconography:** Lucide Icons (`lucide-react`)
- **Database & Backend:** Supabase PostgreSQL with Row Level Security (RLS), in-app messaging, and Cloudflare R2 image storage
- **State & Context:** React Context with persistent sync for Auth, Wishlist, Chat & Notifications

---

## 2. Design System & Palette

- **Warm Ivory (`#F6F1E8`):** Surface backgrounds, subtle cards, and hover accents
- **Burnt Orange (`#D97745`):** Primary brand accent, action buttons, price highlights
- **Charcoal (`#242B32`):** Text headings, top navigation bar, footer, and dark accents
- **Muted Gold (`#E5B94B`):** Badges, student entrepreneur tags, trust indicators
- **Clean White (`#FFFFFF`):** Product card surfaces and high-contrast elements

---

## 3. Product Architecture

### Universal Account System
- **One Single Account:** Students do not register as separate buyers or sellers. Every registered user can both buy and sell using the same account.
- **Unauthenticated Browsing:** Guests can explore categories, search, filter, and inspect product details freely.
- **Protected Actions:** Sign in is required to message sellers, post listings, save to wishlist, or access dashboard settings.

### The 9 Product Categories
1. **Phones & Accessories** (Smartphones, Cases, Chargers, Earbuds, Power Banks)
2. **Laptops & Technology** (Laptops, Monitors, Keyboards, Flash Drives, Bags)
3. **Books & Stationery** (Course Textbooks, Past Papers, Novels, Calculators)
4. **Clothes & Shoes** (Hoodies, Casual Shoes, Sneakers, Campus Merch)
5. **Room Essentials** (Mattresses, Bedding, Kettles, Hotplates, Laundry Bins)
6. **Furniture** (Study Desks, Ergonomic Chairs, Shoe Racks, Bookshelves)
7. **Electronics** (Bluetooth Speakers, Gaming Consoles, Flat Irons, Extensions)
8. **Other Items** (Bicycles, Lab Coats & Stethoscopes, Sports Gear, Instruments)
9. **Beauty & Personal Care** (Wigs, Skincare, Makeup, Fragrances, Nail Products)

### Safe Campus Peer Trading
- **No Platform Custody:** No cart checkout or payment holding. Students arrange inspection in public campus spots (e.g. Student Center, Taifa Hall, Library gate) and settle payment directly via M-Pesa or cash upon receipt.
- **Seller Contact Preferences:** Phone and WhatsApp contact sharing are off by default. Sellers can opt in separately in account settings.

### Separate Secure Admin Portal (`/admin`)
- Accessible to authorized student moderators and campus admins.
- Full overview metrics, user suspension, listing removal, and report moderation queue.

---

## 4. Local Development & Setup

### Prerequisites
- Node.js 22 or newer
- npm

### 1. Installation
```bash
npm ci
```

### 2. Environment Configuration
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure the Supabase URL and keys, a verified Resend sender, and the R2 bucket and credentials described in `.env.example`. Signup and recovery both use Supabase-issued email codes delivered through Resend. Keep service-role, Resend and R2 credentials server-only. Allow `PUT` with the `Content-Type` header from your app's origin in the R2 bucket's CORS configuration.

For Google sign-in, set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` from `.env.example`. In Google Cloud, add each app origin (scheme, host, and port) as an Authorized JavaScript origin. This flow uses Google Identity Services and does not use an OAuth redirect URI or a Google client secret. The app verifies the Google ID token, signs into the existing Supabase account with that email when one exists, and sends accounts without a phone number to `/auth/complete-profile` before they can post listings or reveal seller contact details.

Set `CRON_SECRET` for the scheduled R2 cleanup. Keep `R2_CLEANUP_DELETE_ENABLED=false` until a dry run on the intended bucket returns sensible counts.

### Email verification troubleshooting

- Signup and password recovery generate Supabase codes and send them through Resend. Set `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` in the deployed environment; the sender domain must be verified in Resend. Apply all database migrations, including the rate-limit migrations. Redeploy after changing environment variables.
- Check the application's server logs for `Signup email delivery failed`, `Recovery email delivery failed`, or a rate-limit error, and check Resend delivery logs and spam folders. A successful Resend API response means the message was accepted, not necessarily delivered. Recovery responses intentionally do not disclose whether an account exists.
- Use the newest email code; requesting another replaces the previous code. Supabase controls code expiry. A 403 on `/auth/v1/verify` can mean the code is expired, incorrect, or already consumed. If verification succeeded but password setup was interrupted, use password recovery rather than reusing the signup code.
- A 409 from `/api/auth/signup` means the account is already confirmed: sign in or reset its password. A 422 from Supabase's `/auth/v1/user` can indicate a password-policy rejection; check the response and choose a stronger password. The registration screen now permits a password retry without reusing a consumed code.
- Google Identity Services may log blocked Google telemetry requests when browser extensions block them; those messages do not by themselves establish an authentication failure. A stale Google sign-in page may need a refresh to obtain a new nonce.

Run `npm test` for the local auth regression tests. They use mocks and do not verify live email delivery or hosted Supabase settings.

### 3. Database Setup (Supabase SQL)
**New project:** Run `supabase/schema.sql` in the SQL Editor, then run every file in `supabase/migrations/` in filename order before starting the app. Categories and subcategories are seeded by the catalog migration.

**Existing project:** Back up the database and apply only the unapplied files from `supabase/migrations/` in filename order. Do not run `supabase/schema.sql` on an existing database. The integrity migration turns off existing phone and WhatsApp sharing because the old flags did not record opt-in; sellers can re-enable each option in settings. Apply the migrations before deploying this version. The retired root-level migration scripts are no longer needed.

If publishing fails with `invalid input syntax for type uuid` for a legacy subcategory ID such as `sub-6-2`, apply `supabase/migrations/202612110003_listing_catalog_id_types.sql`. It replaces only the listing function and leaves existing category IDs and listings unchanged.

### 4. Running the Dev Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Building for Production
```bash
npm run typecheck
npm run build
npm run start
```

---

## 5. Staging Checks

Use test accounts and a staging Supabase project and R2 bucket. Confirm that signup, resend, and recovery accept only emailed codes and that a new account's contact details remain private until opt-in. Publish and delete a listing with photos, submit a report as a regular user, and confirm that blocking stops new messages. Review and resolve the report and suspend the listing owner from an authorized admin account. Confirm that the R2 dry run never deletes files before enabling cleanup.

---

## 6. Project Structure

```
campus-market/
├── public/                 # Static assets
├── supabase/
│   ├── schema.sql          # Empty-project bootstrap
│   └── migrations/         # Ordered upgrades, permissions, and category catalog
├── src/
│   ├── app/                # Next.js App Router routes
│   │   ├── admin/          # Admin moderation dashboard
│   │   ├── auth/           # Login & Registration
│   │   ├── categories/     # Category browser & dynamic slugs
│   │   ├── dashboard/      # Universal account dashboard
│   │   ├── listings/       # Product details & listing editor
│   │   ├── messages/       # Internal buyer-seller chat
│   │   ├── notifications/  # Notification center
│   │   ├── safety/         # Campus guidelines & safe trade tips
│   │   ├── search/         # Advanced search, filters & discovery
│   │   ├── sell/           # Post a new listing form
│   │   ├── wishlist/       # Saved products
│   │   ├── globals.css     # Tailwind styles & theme variables
│   │   ├── layout.tsx      # Root layout with providers
│   │   └── page.tsx        # Public marketplace homepage
│   ├── components/         # Reusable modular components
│   │   ├── home/           # Hero, CategoryShowcase, SafetyTips, etc.
│   │   ├── layout/         # Navbar, CategoryNav, Footer, MobileNav
│   │   └── products/       # ProductCard, Grid, Gallery, Modals
│   ├── context/            # Auth, Wishlist & Notification providers
│   ├── lib/
│   │   ├── data/           # Category aliases and location data
│   │   ├── services/       # Marketplace data service layer
│   │   ├── supabase/       # Supabase browser & server clients
│   │   └── utils.ts        # Currency formatting (KSh), dates, WhatsApp links
│   └── types/              # Comprehensive TypeScript interfaces
├── .env.example
├── next.config.js
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

### Marketplace security controls

Apply migrations before deploying application changes, especially `202612120005_audit_fixes.sql`. Listing creation and image association now go through the validated database function; existing listings are retained. Reviews require a conversation about that specific listing and are limited to one per buyer per listing. Admin announcements are delivered to currently active accounts. Uploads are limited to 10 signed URLs per 10 minutes and 30 per 24 hours per active account (not a lifetime storage quota); monitor R2 usage and configure cleanup separately.

Google sign-in currently accepts Gmail/Googlemail addresses only. Users with other Google account email addresses should use email/password or password recovery. This conservative restriction avoids trusting a potentially stale third-party email claim; it also applies to previously created accounts with non-Gmail addresses.

### Listing-specific contact sharing

Apply `202612120006_listing_contact_consent.sql` before deploying the listing-contact changes. The posting checkbox now saves consent for that listing, independently of account-wide contact settings. A listing-specific opt-in shares the profile phone and WhatsApp number with eligible buyers (using the profile phone for WhatsApp when no separate number is set). Account-wide opt-ins still apply to all listings; switching off the listing checkbox does not override them. Sellers can change the individual setting on the listing's Edit page.

The old posting checkbox did not save its value, so previous choices cannot be recovered. Existing listings default to no listing-specific opt-in; sellers who intended to share contact on one of them must edit it and save the checkbox again. Existing account-wide opt-ins are unchanged.

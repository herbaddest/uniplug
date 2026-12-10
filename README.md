# UniPlug — The Campus Plug Marketplace

The premier peer-to-peer campus marketplace where university students and local community members can discover, buy, and sell everyday essentials, textbooks, laptops, hostel furniture, and products from verified sellers.

Features a full reviews & ratings system, universal account architecture, and distinct separated public, dashboard, and administrative experiences. Inspired by familiar African and global e-commerce shopping patterns (Kilimall, Jumia, AliExpress), designed specifically with university campus safety and direct peer trading in mind.

---

## 1. Key Technologies

- **Frontend & App Framework:** Next.js (App Router) with React 18 & TypeScript
- **Styling & Design System:** Tailwind CSS with custom campus color palette
- **Iconography:** Lucide Icons (`lucide-react`)
- **Database & Backend:** Supabase PostgreSQL with Row Level Security (RLS), Realtime messaging, and storage integration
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

### The 8 Product Categories
1. **Phones & Accessories** (Smartphones, Cases, Chargers, Earbuds, Power Banks)
2. **Laptops & Technology** (Laptops, Monitors, Keyboards, Flash Drives, Bags)
3. **Books & Stationery** (Course Textbooks, Past Papers, Novels, Calculators)
4. **Clothes & Shoes** (Hoodies, Casual Shoes, Sneakers, Campus Merch)
5. **Room Essentials** (Mattresses, Bedding, Kettles, Hotplates, Laundry Bins)
6. **Furniture** (Study Desks, Ergonomic Chairs, Shoe Racks, Bookshelves)
7. **Electronics** (Bluetooth Speakers, Gaming Consoles, Flat Irons, Extensions)
8. **Other Items** (Bicycles, Lab Coats & Stethoscopes, Sports Gear, Instruments)

### Safe Campus Peer Trading
- **No Platform Custody:** No cart checkout or payment holding. Students arrange inspection in public campus spots (e.g. Student Center, Taifa Hall, Library gate) and settle payment directly via M-Pesa or cash upon receipt.
- **Seller Contact Preferences:** WhatsApp and phone call buttons are centrally configured in the user profile and only display if the seller enables that contact method.

### Separate Secure Admin Portal (`/admin`)
- Accessible to authorized student moderators and campus admins.
- Full overview metrics, user suspension, listing removal, and report moderation queue.

---

## 4. Local Development & Setup

### Prerequisites
- Node.js 18+ (tested on Node.js v22)
- npm or pnpm

### 1. Installation
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL="UniPlug <no-reply@your-verified-domain.com>"

NEXT_PUBLIC_APP_NAME="Campus Market"
NEXT_PUBLIC_DEFAULT_UNIVERSITY="University of Nairobi"
NEXT_PUBLIC_CURRENCY="KSh"
```
Resend must have the sender domain verified. The sender is used for password recovery emails.

> **Note on Zero-Config Demo Mode:**  
> The application includes a self-contained local storage and mock database layer. If Supabase credentials are not yet set, the entire app (browsing, search, listing creation, internal messaging, wishlist, profile settings, and admin dashboard) remains 100% interactive and fully testable out of the box.

### 3. Database Setup (Supabase SQL)
- **New project:** Run `supabase/schema.sql` once in the Supabase SQL Editor, then apply `supabase/migrations/20261210_marketplace_safety.sql`.
- **Existing project:** Do not run `supabase/schema.sql`; back up the database and apply pending migrations in `supabase/migrations/` in filename order, then run `supabase/migration-grant-permissions.sql`.
- **R2 cleanup:** Set `CRON_SECRET` for authenticated cron requests. Cleanup reports orphan counts without deleting by default. Review a dry run before setting `R2_CLEANUP_DELETE_ENABLED=true`.

### 4. Running the Dev Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Building for Production
```bash
npm run build
npm run start
```

---

## 5. Demo Accounts for Instant Testing

To switch between different student personas, click the user menu in the top right corner:

| User | Role | Purpose |
|------|------|---------|
| **Brian Mwangi** | Admin & Senior Student | Moderation access at `/admin`, sells HP EliteBook & iPhone |
| **Faith Chebet** | Medical Student | Sells Casio ClassWiz calculator, lab coat & physiology textbooks |
| **Kevin Otieno** | Campus Entrepreneur | Runs "Campus Print & Merch" selling hoodies & power banks |
| **Mercy Wambui** | Economics Student | Sells high-density mattress, electric kettle & study desk |

---

## 6. Project Structure

```
campus-market/
├── public/                 # Static assets
├── supabase/
│   └── schema.sql          # Complete PostgreSQL schema, RLS policies & seed data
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
│   │   ├── data/           # Seed categories & campus mock items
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

# Campora OS — Campus & University Operating System

**Campora OS** is a unified university/college management and student engagement platform built with **Next.js 14 (App Router, TypeScript)**, **Tailwind CSS**, **Radix UI / shadcn/ui**, **Firebase Authentication & Cloud Firestore**, and **Firebase Admin SDK**.

---

## 1. Exact Website Master Prompt

> Build **Campora OS**, a single-institution university/college operating system built with **Next.js 14 (App Router, TypeScript, Tailwind CSS, shadcn/ui / Radix UI, Lucide icons, Recharts)** backed by **Firebase Authentication, Cloud Firestore (institution-scoped subcollections + hardened `firestore.rules`), and Firebase Admin SDK**.
>
> **Brand & Visual Identity:**
> - **Brand Mark (`CamporaMark` & `BrandLogo`):** Rounded OS app tile (`rx="10"`) with a diagonal gradient (`#2563EB` → `#4F46E5` → `#7C3AED`), white architectural `"C"` ring, horizontal core bar, and three connected node dots (`#A5F3FC`, `#FFFFFF`, `#DDD6FE`), paired with `"Campora"` + monospace `"OS"` badge (or dynamic uploaded institution logo + short name + `"Campus"` badge when customized by an Admin).
> - **Typography:**
>   - Headings (`h1`–`h6`, `.font-headline`): **Space Grotesk** (`500, 600, 700`), bold tight tracking (`tracking-tight`).
>   - Body (`.font-body`): **Inter** (`400, 500, 600, 700`), antialiased.
>   - Code / Badges / IDs (`.font-code` / `font-mono`): System **monospace**.
> - **Theme & Border Radius:** `next-themes` (`attribute="class"`, `defaultTheme="light"`, `enableSystem`) with header `ThemeToggle`, `0.75rem` base border radius (`--radius: 0.75rem`), soft card elevation (`.shadow-cc`), and subtle radial gradient blur hero accents.
>
> **Single-Institution & Role Architecture (8 Roles):**
> - Roles: `Student`, `Faculty`, `Admin`, `SuperAdmin`, `Placement Officer`, `Society Head`, `Events Organizer`, `Library Head`.
> - **Signup (`/signup`):** Student-only self-registration with **Sign up with College SSO** on top and Email & Password signup below.
> - **Login (`/login`):** **Continue with College SSO** on top (auto-detects Google, Microsoft, or Custom SAML/OIDC config for the institution domain) and Email & Password login below. Redirects authenticated users to their role dashboard (bootstrap SuperAdmin emails live in `src/lib/auth/roles.ts`).
> - **Campus Data (`universities/university-1/...`):** Stores institution branding (`name`, `shortName`, `logoUrl`, `tagline`, `establishmentYear`, `domain`, contact details), SSO config, role assignments, events, registrations, feedback, societies, society roles/applications, placements, applications, mock interviews, resources, courses, enrollments, announcements, tickets, and notifications.
>
> **Pages & Portals:**
> - **Public:** `/` (Landing hero, 4 feature cards, student-centric checklist, footer with Privacy Policy, Terms of Service, FAQ, and centered `© 2026 Campora OS. All rights reserved.`), `/login`, `/signup`, `/forgot-password`, `/faq`, `/privacy`, `/terms`.
> - **Role Dashboards (`/dashboard` + `/dashboard/[role]`):** Dedicated views for `Student`, `Faculty`, `Placement Officer`, `Society Head`, `Events Organizer`, `Library Head`, `Admin`, and `SuperAdmin`.
> - **Admin & SuperAdmin Console (`/admin/*`):**
>   - `/admin/university`: Customize the university/college name, navbar short name, logo upload/URL, tagline, official domain, and contact details.
>   - `/admin/users`: Provision users with optional temporary password via `POST /api/admin/users` (Firebase Admin SDK), assign roles by email, approve/deny pending users.
>   - `/admin/settings`: Institution SSO provider configuration (Google Workspace, Microsoft Entra ID, Custom SAML 2.0 / OIDC).
>   - `/admin/support`: Manage and update campus support ticket statuses.
>   - `/admin/analytics`: Campus-wide metrics and Recharts analytics.
> - **Campus Modules:** `/events`, `/events/create`, `/events/[id]` (digital QR tickets, custom fields, organizer check-in scanner, ratings/feedback, demo/Stripe checkout), `/societies`, `/societies/[id]` (membership & role recruitment applications), `/placements` (job filters, applications, mock interview booking, webcam practice recorder, company guides), `/resources` (study materials & official docs upload/manage), `/announcements` (categorized notices, urgent/emergency pinning, read/acknowledge tracking), `/faculty/courses`, `/faculty/students`, `/support`, and `/profile` (personal info, password linking, academic/extracurriculars, interactive 3-template resume builder + print-to-PDF, portfolio projects, certifications, notification preferences).

---

## 2. Color Scheme & Light / Dark Mode Details

Configured in `src/app/globals.css` and `tailwind.config.ts` using HSL CSS custom properties and `next-themes` (`attribute="class"`, `defaultTheme="light"`, `enableSystem`, `disableTransitionOnChange`).

| Token | Light Mode (`:root`) | Approx. Hex (Light) | Dark Mode (`.dark`) | Approx. Hex (Dark) | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--background` | `223 100% 98%` | `#F5F8FF` | `222 47% 6%` | `#080D17` | Page canvas background |
| `--foreground` | `222 47% 21%` | `#1D2C4F` | `0 0% 98%` | `#FAFAFA` | Primary body & heading text |
| `--card` | `0 0% 100%` | `#FFFFFF` | `222 47% 10%` | `#0E1628` | Card & panel surfaces |
| `--card-foreground` | `222 47% 21%` | `#1D2C4F` | `0 0% 98%` | `#FAFAFA` | Card text |
| `--popover` | `0 0% 100%` | `#FFFFFF` | `222 47% 6%` | `#080D17` | Dropdowns, dialogs, popovers |
| `--popover-foreground` | `222 47% 21%` | `#1D2C4F` | `0 0% 98%` | `#FAFAFA` | Popover text |
| `--primary` | `222 100% 50%` | `#004DFF` | `222 100% 65%` | `#4D82FF` | Primary CTAs, active highlights, links |
| `--primary-foreground` | `0 0% 100%` | `#FFFFFF` | `222 47% 6%` | `#080D17` | Text inside primary buttons |
| `--secondary` | `223 100% 94%` | `#E0E9FF` | `222 47% 15%` | `#142138` | Secondary buttons & subtle badges |
| `--secondary-foreground` | `222 47% 31%` | `#2A3E74` | `0 0% 98%` | `#FAFAFA` | Secondary element text |
| `--muted` | `223 100% 94%` | `#E0E9FF` | `222 47% 15%` | `#142138` | Muted containers & table headers |
| `--muted-foreground` | `222 27% 51%` | `#6074A4` | `222 27% 71%` | `#A1B1D7` | Subtitles, captions, helper text |
| `--accent` | `267 100% 68%` | `#A85CFF` | `267 100% 75%` | `#BB80FF` | Accent purple highlights |
| `--accent-foreground` | `0 0% 98%` | `#FAFAFA` | `222 47% 6%` | `#080D17` | Text on accent surfaces |
| `--destructive` | `0 84.2% 60.2%` | `#EF4444` | `0 62.8% 30.6%` | `#7F1D1D` | Delete / error / emergency actions |
| `--destructive-foreground` | `0 0% 98%` | `#FAFAFA` | `0 0% 98%` | `#FAFAFA` | Text on destructive buttons |
| `--border` / `--input` | `223 100% 90%` | `#CCDBFF` | `222 47% 18%` | `#192743` | Card borders & form input outlines |
| `--ring` | `222 100% 50%` | `#004DFF` | `222 100% 65%` | `#4D82FF` | Focus rings |
| `--chart-1`..`--chart-5` | `222 100% 58%`, `267 100% 68%`, `197 37% 24%`, `43 74% 66%`, `27 87% 67%` | — | `222 100% 68%`, `267 100% 78%`, `30 80% 55%`, `280 65% 60%`, `340 75% 55%` | — | Analytics charts (`Recharts`) |

- **Brand Logo Mark Gradient (`src/components/brand-logo.tsx`):** `#2563EB` → `#4F46E5` → `#7C3AED` with node dots `#A5F3FC`, `#FFFFFF`, and `#DDD6FE`.
- **Corner Radius (`--radius`):** `0.75rem` (`rounded-lg` = `0.75rem`, `rounded-md` = `calc(0.75rem - 2px)`, `rounded-sm` = `calc(0.75rem - 4px)`).

---

## 3. Fonts & Font Styles

- **Google Fonts (`src/app/layout.tsx`):**
  - `Inter` (`400`, `500`, `600`, `700`)
  - `Space Grotesk` (`500`, `600`, `700`)
- **Tailwind Font Families (`tailwind.config.ts`):**
  - `font-headline`: `'Space Grotesk', sans-serif` — applied automatically to `h1`–`h6` in `src/app/globals.css`, paired with `font-bold tracking-tight` (`text-4xl`–`text-7xl` on hero, `text-xl`–`text-3xl` on page headers).
  - `font-body`: `'Inter', sans-serif` — applied on `<body>` with `antialiased`; uses `tabular-nums` for metrics, dates, GPAs, and timestamps.
  - `font-code` / `font-mono`: `monospace` — used for `"OS"` / `"Campus"` pills, QR ticket codes, course/student IDs, and the **Technical Compact** resume template (`font-serif` is used for **Classic Academic**).

---

## 4. Roles, Dashboards & Routes (What Has Been Built)

| Role | Default Dashboard URL | Core Capabilities |
| :--- | :--- | :--- |
| **Student** | `/dashboard` (`/dashboard/student`) | Register for events + digital QR tickets, join societies & apply to roles, apply to jobs & practice interviews, download resources, submit support tickets, build PDF resume. |
| **Faculty** | `/dashboard/faculty` | Create/manage courses (`/faculty/courses`), manage enrolled student rosters (`/faculty/students`), upload study materials (`/resources`), post announcements. |
| **Placement Officer** | `/dashboard/placement` | Post job & internship drives, manage applicant statuses, conduct mock interview scheduling. |
| **Society Head** | `/dashboard/society` | Manage club details, open leadership/team roles, review membership & recruitment applications. |
| **Events Organizer** | `/dashboard/organizer` | Create/publish/archive events, manage custom registration fields, scan/verify QR tickets, send reminders, view attendance charts. |
| **Library Head** | `/dashboard/library` | Upload, categorize, edit, and curate academic & official campus documents. |
| **Admin** | `/dashboard/admin` | Manage users, students, faculty, roles, events, notices, tickets, analytics, SSO settings, and customize institution name, logo, and details (`/admin/university`). |
| **SuperAdmin** | `/dashboard/super-admin` | Full campus authority: customize institution branding (`/admin/university`), provision admins/staff/passwords (`/admin/users`), manage emergency alerts & system analytics. |

---

## 5. What Is Still To Be Made / Paused Integrations

1. **Live Stripe Event Payments (`/api/stripe/checkout`, `/api/stripe/verify`):** Currently runs in Temporary Demo Checkout mode (`demo_cs_...`) when `STRIPE_SECRET_KEY` is unset; needs live Stripe keys + a Stripe webhook endpoint (`/api/stripe/webhook` with `STRIPE_WEBHOOK_SECRET`) for real charges.
2. **External Email Delivery & Web Push (`/api/notifications/send`, `src/lib/services/notifications.ts`):** Emails currently log to an in-browser Demo Email Outbox (`localStorage`) unless `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` are configured; automated 24h/1h event reminder scheduling requires a cron job or Cloud Function.
3. **Enterprise SAML 2.0 / OIDC IdP Providers:** `/admin/settings` and `/login` support Google & Microsoft OAuth plus domain-based SSO detection, while true custom SAML/OIDC providers require configuring Identity Platform SAML/OIDC providers in Firebase Console.
4. **Faculty Gradebook & Student Messaging Actions (`/faculty/courses`, `/faculty/students`):** `"Gradebook"`, `"Message"`, and `"Profile"` row buttons are currently UI placeholders and need modal/drawer workflows backed by Firestore.
5. **Cloud File Storage (Firebase Storage):** Resource files, resumes, avatars, and college logos currently save as inline data URLs in Firestore (capped at 500–600 KB) rather than uploading large assets to Firebase Storage.
6. **Live Video Interview Rooms (`/placements`):** Currently includes local webcam/microphone recording and practice prompts; live peer-to-peer interviewer video signaling (WebRTC/Daily/Zoom) is not yet integrated.
7. **SMS Notifications:** `notificationPrefs.sms` exists in the user schema, with no SMS provider (e.g., Twilio) wired yet.

---

## 6. Local Development, Build & Screenshot Export

```bash
npm install
npm run dev         # Runs on http://localhost:3000
npm run typecheck   # TypeScript verification
npm run lint        # ESLint check
npm run build       # Production standalone build
npm run start       # Starts standalone server on 0.0.0.0:$PORT (falls back to 3000 if $PORT is occupied)
```

To export full-page PNG screenshots of all routes into `./screenshots/` with an offline `index.html` gallery:

```bash
npm install --no-save playwright && npx playwright install chromium
node scripts/export-screenshots.mjs --url=http://localhost:3000 --interactive
```

---
© 2026 Campora OS. All rights reserved.
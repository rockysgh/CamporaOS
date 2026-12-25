# Campora OS — Design System & Style Specification (`design.md`)

> Single source of truth for Campora OS visual design, color tokens, typography, spacing, radii, shadows, motion, iconography, layout shells, navigation, and component specifications. Every value below is extracted directly from the live codebase (`src/app/globals.css`, `tailwind.config.ts`, `src/app/layout.tsx`, `src/components/**`).

---

## 1. Design Philosophy & Brand Identity

- **Product Name:** Campora OS *(formerly conceptualized as Campus Connect)*
- **Visual Direction:** Clean, crisp, high-clarity institutional workspace built on a cool ice-blue canvas (`#F5F8FF`) with pure white cards (`#FFFFFF`), electric cobalt primary actions (`#004CFF`), and soft indigo/violet secondary accents (`#A55CFF` / `#7C3AED`).
- **Density & Hierarchy:** Generous card-based layout, subtle hairline borders (`1px`), minimal elevation (avoiding heavy drop shadows), strong typographic contrast between **Space Grotesk** display headings and **Inter** body text, and `tabular-nums` for every dynamic metric, date, currency, count, and identifier.
- **UI Library Foundation:** **shadcn/ui** (`default` style, `rsc: true`, `cssVariables: true`, baseColor `neutral`) powered by **Radix UI** primitives, **Tailwind CSS v3.4**, `class-variance-authority`, `clsx`, and `tailwind-merge` (`cn()` helper in `src/lib/utils.ts`).
- **Theme Support:** Light (default) and Dark modes via `next-themes` (`attribute="class"`, `defaultTheme="light"`, `enableSystem`, `disableTransitionOnChange`).
- **Iconography:** `lucide-react` (`^0.475.0`), flat stroke icons, consistent stroke weight, paired inside buttons via `[&_svg]:size-4`.

### Brand Logo & Mark (`src/components/brand-logo.tsx`)

#### `CamporaMark` (SVG App Tile)
- **ViewBox:** `0 0 40 40`, `fill="none"`, `shrink-0`
- **Base Tile:** `<rect x="2" y="2" width="36" height="36" rx="10" />`
- **Inner Highlight Border:** `<rect x="2.75" y="2.75" width="34.5" height="34.5" rx="9.25" strokeWidth="1.5" />`
- **Tile Gradient (`#campora-os-bg`, diagonal `(4,4) → (36,36)`):**
  - `0%` → `#2563EB` (Royal Blue)
  - `55%` → `#4F46E5` (Indigo)
  - `100%` → `#7C3AED` (Violet)
- **Highlight Gradient (`#campora-os-highlight`, diagonal `(8,6) → (32,34)`):**
  - `0%` → `#FFFFFF` at `0.32` opacity
  - `100%` → `#FFFFFF` at `0` opacity
- **Glyph — Unified Campus "C" Arc:**
  - `stroke="#FFFFFF"`, `strokeWidth="3.2"`, `strokeLinecap="round"`
  - Path: `M25.8 13.4C24.1 11.7 21.8 10.7 19.2 10.7C13.9 10.7 9.7 14.9 9.7 20C9.7 25.1 13.9 29.3 19.2 29.3C21.8 29.3 24.1 28.3 25.8 26.6`
- **Glyph — OS Core Bar & Connected Nodes:**
  - Horizontal bar: `M19.5 20H28.5`, `stroke="#FFFFFF"`, `strokeOpacity="0.92"`, `strokeWidth="2.4"`, `strokeLinecap="round"`
  - Top node: `cx="28.5" cy="13" r="2.3"`, fill `#A5F3FC` (Cyan 200)
  - Center node: `cx="28.5" cy="20" r="2.4"`, fill `#FFFFFF`
  - Bottom node: `cx="28.5" cy="27" r="2.3"`, fill `#DDD6FE` (Violet 200)

#### `BrandLogo` Size Scale

| Size Token | Mark Dimensions | Wordmark Size | Wordmark Classes |
| :--- | :--- | :--- | :--- |
| `sm` | `h-6 w-6` (`24×24px`) | `text-base` (`16px`) | `font-headline font-bold tracking-tight text-foreground` |
| `md` *(default)* | `h-7 w-7` (`28×28px`) | `text-lg` (`18px`) | `font-headline font-bold tracking-tight text-foreground` |
| `lg` | `h-9 w-9` (`36×36px`) | `text-xl` (`20px`) | `font-headline font-bold tracking-tight text-foreground` |
| `xl` | `h-16 w-16` (`64×64px`) | `text-3xl` (`30px`) | `font-headline font-bold tracking-tight text-foreground` |

- **Logo Gap:** `gap-2.5` (`10px`) between mark and wordmark; `gap-1.5` (`6px`) between name and pill tag; `select-none`.
- **Suffix Pill (`OS` / `Campus`):**
  - `OS` (default): `font-mono text-[0.7em] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 leading-none`
  - `Campus` (custom institution branding): same styling at `text-[0.65em]`, with institution name truncated (`truncate max-w-[150px] sm:max-w-[190px] lg:max-w-[220px] xl:max-w-[260px]`) and logo `rounded-lg object-cover border bg-background`.
- **Optional Role Subtitle** *(e.g. `Root` for SuperAdmin)*: `text-xs font-normal text-muted-foreground ml-0.5` rendered in parentheses.

---

## 2. Color System & Semantic Tokens

All color tokens are defined as raw HSL channels in `src/app/globals.css` (`:root` and `.dark`) and consumed in `tailwind.config.ts` via `hsl(var(--token))`.

### Light Theme (`:root`)

| CSS Variable | HSL Value | Computed Hex | Tailwind Token | Primary Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--background` | `223 100% 98%` | `#F5F8FF` | `bg-background` | App canvas / page background |
| `--foreground` | `222 47% 21%` | `#1C2B4F` | `text-foreground` | Primary body & heading text |
| `--card` | `0 0% 100%` | `#FFFFFF` | `bg-card` | Cards, sticky header, landing alternating sections |
| `--card-foreground` | `222 47% 21%` | `#1C2B4F` | `text-card-foreground` | Text inside cards |
| `--popover` | `0 0% 100%` | `#FFFFFF` | `bg-popover` | Dropdowns, popovers, selects |
| `--popover-foreground` | `222 47% 21%` | `#1C2B4F` | `text-popover-foreground` | Text inside popovers |
| `--primary` | `222 100% 50%` | `#004CFF` | `bg-primary` / `text-primary` | Brand CTAs, active nav links, links, focus ring, primary charts |
| `--primary-foreground` | `0 0% 100%` | `#FFFFFF` | `text-primary-foreground` | Text on primary surfaces |
| `--secondary` | `223 100% 94%` | `#E0E9FF` | `bg-secondary` | Secondary buttons, progress tracks, soft chips |
| `--secondary-foreground` | `222 47% 31%` | `#2A4074` | `text-secondary-foreground` | Text on secondary surfaces |
| `--muted` | `223 100% 94%` | `#E0E9FF` | `bg-muted` | Active nav bg, tabs rail, table hover (`muted/50`), avatar fallback |
| `--muted-foreground` | `222 27% 51%` | `#6075A4` | `text-muted-foreground` | Descriptions, metadata, table headers, placeholders |
| `--accent` | `267 100% 68%` | `#A55CFF` | `bg-accent` | Hover accent on outline/ghost buttons & cards, violet highlights |
| `--accent-foreground` | `0 0% 98%` | `#FAFAFA` | `text-accent-foreground` | Text on solid accent surfaces |
| `--destructive` | `0 84.2% 60.2%` | `#EF4444` | `bg-destructive` | Emergency alert banner, delete actions, error toasts, unread badge |
| `--destructive-foreground` | `0 0% 98%` | `#FAFAFA` | `text-destructive-foreground` | Text on destructive surfaces |
| `--border` | `223 100% 90%` | `#CCDAFF` | `border-border` | Global hairline borders (applied via `* { @apply border-border; }`) |
| `--input` | `223 100% 90%` | `#CCDAFF` | `border-input` | Input, textarea, select, and outline button borders; unchecked switch track |
| `--ring` | `222 100% 50%` | `#004CFF` | `ring-ring` | Focus-visible ring (`2px`) |

### Dark Theme (`.dark`)

| CSS Variable | HSL Value | Computed Hex | Notes |
| :--- | :--- | :--- | :--- |
| `--background` | `222 47% 6%` | `#080C16` | Deep midnight navy canvas |
| `--foreground` | `0 0% 98%` | `#FAFAFA` | Crisp off-white text |
| `--card` | `222 47% 10%` | `#0E1525` | Elevated navy surface |
| `--card-foreground` | `0 0% 98%` | `#FAFAFA` | Text inside cards |
| `--popover` | `222 47% 6%` | `#080C16` | Matches base background |
| `--popover-foreground` | `0 0% 98%` | `#FAFAFA` | Text inside popovers |
| `--primary` | `222 100% 65%` | `#4D82FF` | Lightened cobalt for AA contrast on navy |
| `--primary-foreground` | `222 47% 6%` | `#080C16` | Dark navy ink on bright blue buttons |
| `--secondary` | `222 47% 15%` | `#141F38` | Dark slate surface |
| `--secondary-foreground` | `0 0% 98%` | `#FAFAFA` | Light text |
| `--muted` | `222 47% 15%` | `#141F38` | Active nav bg, tabs rail, hover tint |
| `--muted-foreground` | `222 27% 71%` | `#A1ADC9` | Soft blue-gray metadata |
| `--accent` | `267 100% 75%` | `#B980FF` | Lightened violet |
| `--accent-foreground` | `222 47% 6%` | `#080C16` | Dark navy ink |
| `--destructive` | `0 62.8% 30.6%` | `#7F1D1D` | Deep crimson alert/danger fill |
| `--destructive-foreground` | `0 0% 98%` | `#FAFAFA` | Light text |
| `--border` | `222 47% 18%` | `#182543` | Subtle navy hairline |
| `--input` | `222 47% 18%` | `#182543` | Matches border |
| `--ring` | `222 100% 65%` | `#4D82FF` | Matches dark primary |

### Data Visualization / Chart Tokens

| Token | Light HSL | Light Hex | Dark HSL | Dark Hex |
| :--- | :--- | :--- | :--- | :--- |
| `--chart-1` | `222 100% 58%` | `#2969FF` | `222 100% 68%` | `#5C8DFF` |
| `--chart-2` | `267 100% 68%` | `#A55CFF` | `267 100% 78%` | `#C18FFF` |
| `--chart-3` | `197 37% 24%` | `#274754` | `30 80% 55%` | `#E88C30` |
| `--chart-4` | `43 74% 66%` | `#E8C468` | `280 65% 60%` | `#AF57DB` |
| `--chart-5` | `27 87% 67%` | `#F4A462` | `340 75% 55%` | `#E23670` |

### Status & Utility Colors (Ad-hoc Tailwind Classes)
Used sparingly for semantic statuses where core tokens don't distinguish positive/warning/info:
- **Success / Live / Active / Approved:** `text-green-500`, `text-green-600 dark:text-green-400`, `border-green-500`, `bg-green-500`
- **Warning / Draft / Pending Review:** `text-amber-600 dark:text-amber-400`
- **Info / Study Material Bar:** `text-blue-500`, `bg-blue-500`
- **Secondary Metric / Official Doc Bar:** `text-orange-500`, `bg-orange-500`
- **Sparkle / Highlight Icon (Landing):** `text-yellow-400`
- **Text Selection:** `selection:bg-primary/30` on `body` (overridden by `selection:bg-primary/20` on root layout `body`)

### Historical Note on Tokens
`docs/blueprint.md` originally suggested `#2962FF` (primary), `#E6EDFF` (background), and `#A259FF` (accent). The authoritative implementation uses the HSL tokens in `src/app/globals.css` listed above (`#004CFF`, `#F5F8FF`, `#A55CFF`).

*Also note:* `tailwind.config.ts` declares `sidebar.*` color utilities referencing `--sidebar-*` CSS variables, which are not defined in `globals.css` because Campora OS uses a top sticky header + mobile left `Sheet` rather than a persistent sidebar.

---

## 3. Typography

### Font Families
Loaded via Google Fonts `<link>` in `src/app/layout.tsx`:
```html
https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap
```

| Role | Tailwind Class | Font Stack | Loaded Weights | Applied Automatically To |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Headings** | `font-headline` | `'Space Grotesk', sans-serif` | `500`, `600`, `700` | `h1`, `h2`, `h3`, `h4`, `h5`, `h6` (global `@layer base`) + `BrandLogo` |
| **Body / UI** | `font-body` | `'Inter', sans-serif` | `400`, `500`, `600`, `700` | `<body>` with `antialiased` |
| **Code / Identifiers** | `font-mono` / `font-code` | System monospace (`monospace`) | Default | Email domains (`@domain`), ticket codes, OTP codes, UIDs, logo pills, temp passwords |

### Type Scale & Usage Patterns

| Element | Classes | Approx Size / Line Height | Tracking |
| :--- | :--- | :--- | :--- |
| **Landing Hero `h1`** | `text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-headline font-bold tracking-tight leading-tight` | `36px → 48px → 60px → 72px` | `-0.025em` |
| **Landing Section `h2`** | `text-3xl sm:text-4xl font-headline font-bold` | `30px → 36px` | Default |
| **Dashboard Page `h1`** | `text-2xl md:text-3xl font-headline font-bold tracking-tight` *(or `text-3xl font-headline font-bold`)* | `24px → 30px` | `-0.025em` |
| **Sub-page / Admin `h1`** | `text-xl md:text-2xl font-headline font-bold` | `20px → 24px` | Default |
| **KPI Metric Value** | `text-2xl font-bold tabular-nums` | `24px / 32px` | Default |
| **Card Title (`CardTitle`)** | `text-2xl font-semibold leading-none tracking-tight` *(often overridden to `text-lg`, `text-base`, or `text-sm font-medium` on KPI cards)* | `14px–24px` | `-0.025em` |
| **Dialog Title** | `text-lg font-semibold leading-none tracking-tight` | `18px / 18px` | `-0.025em` |
| **Body Default** | `text-sm` | `14px / 20px` | Default |
| **Hero Subtitle** | `text-lg md:text-xl text-muted-foreground leading-relaxed` | `18px → 20px` | Default |
| **Card Description / Secondary** | `text-sm text-muted-foreground` / `text-xs text-muted-foreground` | `14px` / `12px` | Default |
| **Micro Meta / Timestamps** | `text-[11px] text-muted-foreground tabular-nums` or `text-[10px] text-muted-foreground` | `10px–11px` | Default |
| **Uppercase Section Label** | `text-xs font-semibold uppercase tracking-wider text-muted-foreground` or `text-[10px] uppercase font-medium text-muted-foreground` | `10px–12px` | `0.05em` |
| **Badge / Pill Label** | `text-xs font-semibold` *(compact variants use `text-[10px]`)* | `10px–12px` | Default |
| **Brand Tag Pill (`OS`/`Campus`)** | `font-mono text-[0.7em] font-semibold uppercase tracking-widest leading-none` | Proportional | `0.1em` |

### Numeric & Text Conventions
- **Tabular Numerals:** Apply `tabular-nums` to KPI counters, tab badge counts, prices, salary ranges, percentages, timers, notification badge counts, dates, and phone numbers.
- **Truncation:** Use `line-clamp-1` on card titles/alerts, `line-clamp-2` on card descriptions & notification bodies, `truncate` on long domain/venue/email strings.

---

## 4. Radii, Borders & Elevation

### Border Radius Scale (`--radius: 0.75rem` / `12px`)

| Token | Formula | Computed Value | Where Used |
| :--- | :--- | :--- | :--- |
| `rounded-sm` | `calc(var(--radius) - 4px)` | `8px` (`0.5rem`) | `TabsTrigger`, small close buttons |
| `rounded-md` | `calc(var(--radius) - 2px)` | `10px` (`0.625rem`) | `Button`, `Input`, `Textarea`, `TabsList`, `Toast`, nav link items, brand suffix pill |
| `rounded-lg` | `var(--radius)` | `12px` (`0.75rem`) | `Card`, `DialogContent` (`sm:rounded-lg`), inner list rows, custom logo mark |
| `rounded-xl` | Tailwind default | `12px` | Dashboard institution avatar tile, mobile nav active links |
| `rounded-2xl` | Tailwind default | `16px` | Landing feature showcase frame |
| `rounded-3xl` | Tailwind default | `24px` | Landing brand mark halo |
| `rounded-full` | `9999px` | Pill / Circle | `Badge`, `Avatar`, `Switch`, `Progress`, landing CTA/trust chips, icon buttons |

### Border Strategy
- Global base rule: `* { @apply border-border; }` ensures all explicit `border`, `border-b`, `border-t`, `border-y`, `border-r`, `border-l` use `#CCDAFF` (light) / `#182543` (dark) automatically.
- Cards and containers rely on crisp `1px` borders (`border` or `border-border/50`) rather than heavy drop shadows.
- Interactive card hover: `hover:border-primary/40 transition-colors` (directories) or `hover:shadow-primary/10 hover:-translate-y-1 transition-all` (landing feature cards).
- Dashed empty/hint containers: `border border-dashed rounded-md`.

### Shadow & Elevation Scale

| Class / Token | Value | Usage |
| :--- | :--- | :--- |
| `shadow-sm` | Tailwind `0 1px 2px 0 rgb(0 0 0 / 0.05)` | Default `Card`, active `TabsTrigger` |
| `shadow-lg` | Tailwind default | `DialogContent`, `SheetContent`, `Toast`, landing hero pill & feature cards |
| `shadow-2xl` | Tailwind default | Landing showcase panel |
| `.shadow-cc` *(custom utility)* | `0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.025)` | Defined in `src/app/globals.css` for soft elevated campus cards |
| Overlay Scrim | `bg-black/80` | `DialogOverlay`, `SheetOverlay` |
| Header Backdrop (Landing) | `bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60` | Landing sticky header |

### Z-Index Layers

| Layer | Class | Component |
| :--- | :--- | :--- |
| App Sticky Header | `z-30` | `AppHeader` (`<header>`) |
| Landing Sticky Header | `z-50` | Landing `<header>` |
| Modal / Sheet Overlay & Content | `z-50` | `Dialog`, `Sheet`, `AlertDialog` |
| Toast Viewport | `z-[100]` | `ToastViewport` |

---

## 5. Layout System, Spacing & Breakpoints

### Responsive Breakpoints (Tailwind Defaults)
- `sm`: `640px`
- `md`: `768px` *(Desktop top navigation switches on; mobile hamburger `Sheet` hides)*
- `lg`: `1024px` *(Nav gap expands `gap-1` → `gap-2`; page padding expands `p-4` → `p-8`)*
- `xl`: `1280px` *(Custom brand name max-width expands up to `260px`)*

### Canonical Shell Patterns

#### 1. Authenticated App Shell (`AppHeader` + `<main>`)
- **Outer Wrapper:** `flex min-h-screen w-full flex-col bg-background`
- **Sticky Header (`src/components/layout/header.tsx`):**
  - `flex h-16 items-center justify-between gap-3 lg:gap-4 border-b bg-card px-3 sm:px-4 lg:px-6 sticky top-0 z-30`
  - Fixed height: `64px` (`h-16`)
  - Left zone: Mobile menu button (`md:hidden`) + logo (`CamporaMark` icon-only below `sm`, full `BrandLogo` at `sm+`)
  - Center zone: `RoleNav` (`hidden md:flex flex-1 min-w-0 justify-center`)
  - Right zone: `ThemeToggle` + Notifications dropdown (`Bell` icon button with unread `bg-destructive` dot/count badge) + User avatar menu (`h-8 w-8` avatar inside `size="icon"` `rounded-full` button)
- **Emergency Alert Banner** *(conditionally rendered below header)*:
  - `bg-destructive text-destructive-foreground px-4 lg:px-6 py-2.5 border-b border-destructive/30`
  - Inner container: `max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm`
- **Main Content Container:**
  - Standard hubs (Student, Events, Societies, Placements, Society Console): `flex-1 space-y-6 p-4 md:p-8 max-w-7xl mx-auto w-full`
  - Admin Settings / University Details: `max-w-5xl mx-auto w-full p-4 lg:p-8 gap-6`
  - Admin Analytics: `max-w-6xl mx-auto w-full p-4 lg:p-8 gap-6`
  - Full-bleed Dashboards (Admin, SuperAdmin, Faculty, Organizer, Library): `flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto`

#### 2. Page Header Bar (Inside `<main>`)
```text
flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5
```
- Left: `<h1>` title + `text-sm text-muted-foreground mt-1` subtitle *(or optional `h-12 w-12 rounded-xl` institution logo tile beside title on Admin/SuperAdmin dashboards)*.
- Right: Primary CTA button(s) (`flex flex-wrap items-center gap-2`).
- Back navigation on nested Admin/Create pages: `<Button variant="outline" size="icon" className="h-8 w-8">` with `<ArrowLeft className="h-4 w-4" />`.

#### 3. Auth Pages (`/login`, `/signup`, `/forgot-password`)
- Wrapper: `relative flex min-h-screen items-center justify-center bg-background p-4`
- Card: `w-full max-w-md border` (`448px` max width)
- Centered brand mark, clean form stack (`space-y-4`), primary action button full width.

#### 4. Landing Page (`/`)
- Sticky translucent header (`h-16`)
- Hero section: `py-20 md:py-32` with dual blurred ambient gradient blobs behind text (`opacity-40 dark:opacity-20`, `blur-[106px]`):
  - Left blob: `from-primary to-purple-400 dark:from-blue-700`, `h-56`
  - Right blob: `from-cyan-400 to-sky-300 dark:to-indigo-600`, `h-32`
- Alternating sections: `bg-background` → `bg-card` (`py-20 md:py-28`) → `bg-background` → `bg-card border-t py-10` footer.
- Feature grid: `grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 max-w-7xl mx-auto`
- Split showcase: `grid md:grid-cols-2 gap-12 items-center max-w-6xl`

#### 5. Common Grid Patterns
- **4-Column KPI Strip:** `grid gap-4 sm:grid-cols-2 lg:grid-cols-4` *(or `md:grid-cols-2 lg:grid-cols-4`)*
- **Directory Card Grids (Events / Societies):** `grid gap-6 sm:grid-cols-2 lg:grid-cols-3`
- **Asymmetric Dashboard Split:** `grid gap-6 md:grid-cols-3` with primary panel `md:col-span-2` and side panel `1 col` (or `lg:grid-cols-5` with `lg:col-span-3` / `lg:col-span-2` in Admin Settings).

---

## 6. Navigation Specification (`src/components/navigation/role-nav.tsx`)

### Desktop Adaptive Overflow (`RoleNav`)
- Uses a hidden off-flow measurement strip + `ResizeObserver` + `document.fonts.ready` to measure exact nav item widths.
- Automatically folds overflowing links into a **`More ⌄`** `DropdownMenu` (`w-48`, `align="end"`) so the header **never wraps or clips**.
- **Link Styling:**
  - Base: `px-2.5 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0 text-sm font-medium transition-colors hover:text-primary`
  - Active: `text-primary bg-muted`
  - Inactive: `text-muted-foreground`
  - Icon: `h-4 w-4 shrink-0`

### Mobile Drawer (`RoleMobileNav`)
- Opens inside `SheetContent side="left" className="flex flex-col overflow-y-auto w-72 sm:w-80"`
- Link Styling: `flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-base sm:text-lg font-medium transition-all hover:text-primary`
- Active: `bg-muted text-primary` · Inactive: `text-muted-foreground`
- Icon: `h-5 w-5 shrink-0`

### Role Navigation Matrix

| Role | Root Href | Items |
| :--- | :--- | :--- |
| **Student** | `/dashboard` | Dashboard, Events, Societies, Placements, News, Resources, Support, Profile |
| **Admin** | `/dashboard/admin` | Dashboard, Users & Roles, News, Support, Analytics, Settings |
| **SuperAdmin** *(subtitle: `Root`)* | `/dashboard/super-admin` | Dashboard, Users & Roles, News, Support, Analytics, Settings |
| **Faculty** *(mobile: `Faculty Hub`)* | `/dashboard/faculty` | Dashboard, Courses, News, Resources, Queries, Profile |
| **Placement Officer** *(mobile: `Placement Hub`)* | `/dashboard/placement` | Dashboard, Job Board, Pipeline, Interviews, Profile |
| **Society Head** *(mobile: `Society Hub`)* | `/dashboard/society` | Dashboard, Directory, Recruitment, Events, Profile |
| **Events Organizer** *(mobile: `Events Console`)* | `/dashboard/organizer` | Dashboard, All Events, Create Event, News, Profile |
| **Library Head** *(mobile: `Library Center`)* | `/dashboard/library` | Dashboard, Catalog & Resources, Announcements, Profile |

---

## 7. Core Component Specifications (`src/components/ui/**`)

### Button (`button.tsx`)
- **Base:** `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0`
- **Variants:**
  - `default`: `bg-primary text-primary-foreground hover:bg-primary/90`
  - `destructive`: `bg-destructive text-destructive-foreground hover:bg-destructive/90`
  - `outline`: `border border-input bg-background hover:bg-accent hover:text-accent-foreground`
  - `secondary`: `bg-secondary text-secondary-foreground hover:bg-secondary/80`
  - `ghost`: `hover:bg-accent hover:text-accent-foreground`
  - `link`: `text-primary underline-offset-4 hover:underline`
- **Sizes:**
  - `default`: `h-10 px-4 py-2` (`40px`)
  - `sm`: `h-9 rounded-md px-3` (`36px`)
  - `lg`: `h-11 rounded-md px-8` (`44px`)
  - `icon`: `h-10 w-10` (`40×40px`)
  - *Note:* Inline header/table icon buttons frequently override to `h-8 w-8` or `h-7 px-2 text-xs`.

### Card (`card.tsx`)
- **Shell:** `rounded-lg border bg-card text-card-foreground shadow-sm`
- **Header:** `flex flex-col space-y-1.5 p-6`
- **Title:** `text-2xl font-semibold leading-none tracking-tight`
- **Description:** `text-sm text-muted-foreground`
- **Content / Footer:** `p-6 pt-0` (Footer adds `flex items-center`)
- **KPI Card Convention:** `CardHeader` uses `flex flex-row items-center justify-between pb-2 space-y-0`, title `text-sm font-medium` (or `text-muted-foreground`), trailing Lucide icon `h-4 w-4 text-muted-foreground`, value `text-2xl font-bold tabular-nums`, caption `text-xs text-muted-foreground`.
- **Media Directory Card Convention (Events):** `overflow-hidden border hover:border-primary/40 transition-colors flex flex-col`; image container `relative h-44 bg-muted` with `object-cover`; content `p-4 flex flex-col flex-1`.

### Badge (`badge.tsx`)
- **Base:** `inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2`
- **Variants:** `default` (`bg-primary`), `secondary` (`bg-secondary`), `destructive` (`bg-destructive`), `outline` (`text-foreground`).

### Form Controls (`input.tsx`, `textarea.tsx`, `switch.tsx`)
- **Input:** `flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50`
- **Textarea:** Same styling, `min-h-[80px]`.
- **Switch:** Track `h-6 w-11 rounded-full border-2 border-transparent` (`bg-primary` checked / `bg-input` unchecked); Thumb `h-5 w-5 rounded-full bg-background shadow-lg`, translates `translate-x-5` when checked.

### Tabs (`tabs.tsx`)
- **List Rail:** `inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground`
- **Trigger:** `inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm`
- **Content:** `mt-2`

### Table (`table.tsx`)
- **Scroll Wrapper:** `relative w-full overflow-auto`
- **Table:** `w-full caption-bottom text-sm`
- **Head Cell (`TableHead`):** `h-12 px-4 text-left align-middle font-medium text-muted-foreground`
- **Body Row (`TableRow`):** `border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted` (last row border removed)
- **Body Cell (`TableCell`):** `p-4 align-middle`

### Dialog & Sheet (`dialog.tsx`, `sheet.tsx`)
- **Dialog:** Centered fixed modal, `w-full max-w-lg border bg-background p-6 shadow-lg sm:rounded-lg gap-4`; overlay `bg-black/80`; close button `right-4 top-4` with `X` (`h-4 w-4`). Larger forms override to `max-w-xl max-h-[90vh] overflow-y-auto`.
- **Sheet:** Edge drawer (`w-3/4 sm:max-w-sm`, overridden to `w-72 sm:w-80` in header nav), `bg-background p-6 shadow-lg`, animated slide transition (`300ms` out / `500ms` in).

### Notifications, Avatars & Progress
- **Avatar (`avatar.tsx`):** `h-10 w-10 rounded-full` (`h-8 w-8` in header), fallback `bg-muted` with single uppercase initial.
- **Progress (`progress.tsx`):** Track `h-4 w-full rounded-full bg-secondary` (commonly overridden to `h-2` on dashboards); indicator `bg-primary transition-all`.
- **Toast (`toast.tsx`):** Bottom-right on `sm+`, top on mobile (`md:max-w-[420px]`), `rounded-md border p-6 pr-8 shadow-lg`. Variants: `default` (`bg-background text-foreground`) and `destructive` (`bg-destructive text-destructive-foreground`).
- **Header Notification Dropdown:** `w-[calc(100vw-1.5rem)] sm:w-[360px] p-0`; list `max-h-80 overflow-y-auto divide-y`; unread row tint `bg-primary/5` + `h-2 w-2 rounded-full bg-primary` dot; unread counter pill on bell `min-w-[18px] h-[18px] rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold tabular-nums`.

---

## 8. Motion & Animations

Configured via `tailwindcss-animate` and `tailwind.config.ts`:
- **Accordion:** `accordion-down` / `accordion-up` — `0.2s ease-out`
- **Dialog / Popover:** `animate-in` / `animate-out` with `fade-in-0` / `fade-out-0`, `zoom-in-95` / `zoom-out-95`, and subtle slide offset (`duration-200`)
- **Sheet:** Slide from edge (`data-[state=closed]:duration-300 data-[state=open]:duration-500`)
- **ThemeToggle Icons:** `Sun` and `Moon` (`h-[1.2rem] w-[1.2rem]`) cross-rotate & scale (`rotate-0 scale-100` ↔ `rotate-90 scale-0`)
- **Interactive Transitions:**
  - Buttons / Links / Rows: `transition-colors`
  - Tabs / Progress / Hover Cards: `transition-all`
  - Landing Feature Cards: `hover:-translate-y-1 transition-all`
  - Landing Brand Halo: `group-hover:scale-105 duration-500`
- **Motion Library Installed:** `motion` (`^14.14.0`) available for richer orchestrated transitions when needed.

---

## 9. Imagery & Local Visual Assets

Stored in `public/images/` (served from `/images/*`):
- `/images/campus-event-tech.jpg` — University Auditorium Summit (default Event banner fallback)
- `/images/campus-event-cultural.jpg` — Courtyard Cultural Evening
- `/images/society-robotics.jpg` — Engineering & Robotics Lab (default Society cover)
- `/images/company-campus-hub.jpg` — Innovation & Career Atrium (default Placement company banner)

**Image Rules:**
- Always render remote/user-provided URLs with `referrerPolicy="no-referrer"`.
- Card thumbnails use `object-cover` inside explicit-height relative containers (`h-44`, `h-36`, `aspect-video`) with `bg-muted` fallback.
- Uploaded institution logos are rendered as square rounded tiles (`rounded-lg` or `rounded-xl`, `object-cover border bg-background`).

---

## 10. Quick Reference — Do's & Don'ts

**Do**
- Always use semantic CSS variable classes (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border`, `bg-primary`) so Light and Dark modes stay synchronized.
- Keep `font-headline` (Space Grotesk) for page/section headings and `font-body` (Inter) for body copy, controls, and tables.
- Add `tabular-nums` on every counter, price, salary, percentage, timer, date, and phone number.
- Use `font-mono` for domains, ticket codes, OTP codes, IDs, and logo pills (`OS` / `Campus`).
- Build modals, confirmations, and notifications with shadcn `Dialog`, `Sheet`, and `Toast` (never native `window.alert` / `window.confirm`).
- Keep `RoleNav` adaptive and mobile menus inside left `SheetContent`.

**Don't**
- Don't hardcode light-only hex colors (`#fff`, `#000`, `#f5f8ff`) in component JSX where semantic tokens apply.
- Don't mix heavy shadows onto bordered dashboard cards—reserve `shadow-lg` / `shadow-2xl` for overlays, toasts, and marketing hero accents.
- Don't introduce extra display fonts outside `Space Grotesk`, `Inter`, and system `monospace`.
- Don't exceed `1px` borders on standard cards and tables.

---

## 11. Complete Screen-by-Screen UI Blueprint

Every route, sub-state, modal, card, table column, form field, button label, empty state, and icon class below is documented verbatim from the live Campora OS source code.

### 11.1 Global Chrome, Shared Overlays & Gate States

#### `AppHeader` (`src/components/layout/header.tsx`)
- **Bar:** `flex h-16 items-center justify-between gap-3 lg:gap-4 border-b bg-card px-3 sm:px-4 lg:px-6 sticky top-0 z-30`
- **Left Zone:**
  - Mobile menu button (`md:hidden`): `Button variant="outline" size="icon"` with `Menu` (`h-5 w-5`), opens left `SheetContent` (`w-72 sm:w-80`) rendering `RoleMobileNav`.
  - Logo link (routes to role dashboard): `<sm` renders icon-only `CamporaMark size="md"` (or custom `h-7 w-7 rounded-lg object-cover border` logo); `sm+` renders full `BrandLogo size="md"` *(shows custom short name when `university.name !== 'Campora OS University'`)*.
- **Center Zone:** `hidden md:flex flex-1 min-w-0 justify-center` rendering adaptive `RoleNav` (folds overflow into `More ⌄` dropdown `w-48`).
- **Right Zone:** `flex items-center gap-1.5 sm:gap-2.5 shrink-0`
  - `ThemeToggle` (`Sun` / `Moon` cross-rotating icon button).
  - **Notifications Bell:** `Button variant="ghost" size="icon" rounded-full relative` + `Bell` (`h-5 w-5`). When `unreadCount > 0`, displays absolute badge `min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold tabular-nums` (`9+` cap).
    - **Dropdown (`w-[calc(100vw-1.5rem)] sm:w-[360px] p-0`):**
      - Header row: Title `Notifications` + `{unreadCount} unread`; actions `Push` (`BellRing`, shown when push not granted) and `Mark all` (`CheckCheck`, shown when unread > 0).
      - Body (`max-h-80 overflow-y-auto divide-y`): Each row (`p-3.5 text-sm hover:bg-muted/50`, unread tint `bg-primary/5`) shows title, unread `h-2 w-2 rounded-full bg-primary` dot, `line-clamp-2` message, relative timestamp (`text-[11px] tabular-nums`), and `Open` link (`ExternalLink`). Empty state: `"You are all caught up. Event confirmations, club updates, and placement alerts appear here."`
      - Footer (`border-t px-3 p-2`): `Campus News` link (`/announcements`) + `Demo Email Outbox ({count})` ghost button (`Mail`).
  - **User Menu:** `Button variant="secondary" size="icon" rounded-full` wrapping `Avatar h-8 w-8` (uppercase initial fallback).
    - Dropdown: Label with `{displayName}` + `{profile.role || 'Member'}`; items `Profile & Career`, `Support`, separator, `Logout`.

#### Emergency Alert Banner (Conditional — Below `AppHeader`)
- Outer: `bg-destructive text-destructive-foreground px-4 lg:px-6 py-2.5 border-b border-destructive/30`
- Inner: `max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm`
- Left: `ShieldAlert` (`h-5 w-5`) + uppercase `{category} Alert` + bold `{title}:` + `line-clamp-1` `{content}`.
- Right: `Emergency Contacts` (`variant="secondary" size="sm" h-7 text-xs` → `/announcements`) + `Acknowledge` (`variant="outline" size="sm" h-7 text-xs bg-transparent border-destructive-foreground/40` with `Check`).

#### Temporary Demo Email Outbox Dialog (Opened from Notification Dropdown)
- `DialogContent className="sm:max-w-lg"`
- Title: `Mail` icon + `"Temporary Demo Email Outbox"`
- Description: `"Captured transactional emails (confirmations, receipts, and reminders) while Resend SMTP keys are paused."`
- Scroll list (`max-h-80 overflow-y-auto divide-y border rounded-md`): Each item shows subject (`font-semibold text-sm`), uppercase monospace mode chip (`px-1.5 py-0.5 rounded bg-muted text-[10px]`), `To:` / `From:`, body (`whitespace-pre-wrap`), and locale timestamp (`text-[11px] tabular-nums`).
- Empty state: `"No demo emails sent yet. Register for an event, pay a demo ticket, or trigger a test alert to inspect emails here."`
- Footer: `Clear Outbox` (`variant="outline" size="sm"`, `Trash2`, conditional) + `Close` (`size="sm"`).

#### Sign-In Required Gate Card (Shared Unauthenticated Guard)
- Centered inside `<main className="flex-1 flex items-center justify-center p-4">`:
- `Card className="max-w-md w-full text-center p-8 border"` with title (`text-xl font-bold mb-2`), description, and full-width `Go to Log In` button (`mt-6 w-full` → `/login`).
- Used on: `/dashboard` (`Sign In Required`), `/dashboard/faculty` (`Faculty Sign In Required`), `/events`, `/events/create`, `/announcements`, `/resources`, `/support` (`Campus Support Center`).

#### Global Error Boundary (`src/app/error.tsx`)
- Full-screen centered (`flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center`).
- `max-w-md space-y-4`: `h2` (`text-2xl font-headline font-bold`) `"Something went wrong"` + error message (`text-sm text-muted-foreground`) + `Try again` button.

---

### 11.2 Public, Marketing & Legal Pages

#### Landing Page — `/` (`src/app/page.tsx`)
- **Sticky Header:** `sticky top-0 z-50 h-16 border-b bg-background/95 backdrop-blur`. Left: `BrandLogo size="md"`. Right desktop (`md:flex`): `ThemeToggle` + `Log In` (`ghost`) + `Sign Up` (`default`). Right mobile (`md:hidden`): `ThemeToggle` + `Get Started` (`sm` → `/login`).
- **Section 1 — Hero (`py-20 md:py-32 relative overflow-hidden`):**
  - Dual blurred ambient gradient blobs behind content (`grid-cols-2 -space-x-52 opacity-40 dark:opacity-20`): left `blur-[106px] h-56 bg-gradient-to-br from-primary to-purple-400 dark:from-blue-700`, right `blur-[106px] h-32 bg-gradient-to-r from-cyan-400 to-sky-300 dark:to-indigo-600`.
  - Eyebrow chip (`rounded-full border bg-card px-4 py-2 shadow-lg`): `Sparkles` (`text-yellow-400`) + `"Your complete campus companion"`.
  - Headline `h1`: `"Your Central Hub for"` + line break + `<span className="text-primary">Campus Life</span>` (`text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-headline font-bold tracking-tight leading-tight`).
  - Subtitle: `"Connecting students, societies, and opportunities. Everything you need to thrive at university, all in one place."` (`max-w-3xl text-lg md:text-xl text-muted-foreground`).
  - CTA: `Get Started` + `ArrowRight` (`size="lg" rounded-full px-8 h-12` → `/signup`).
  - 3 Trust Chips (`rounded-full border border-primary/20 px-5 py-2`): `ShieldCheck` `"Secure & Private"`, `Zap` `"Instant Access"`, `Users` `"Campus Community"`.
- **Section 2 — `"Why Campora OS?"` (`py-20 md:py-28 bg-card`):**
  - Subtitle: `"We provide the tools to streamline your university experience, from academics to social life."`
  - 4-column grid (`sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl`). Cards: `p-8 text-center shadow-lg hover:shadow-primary/10 hover:-translate-y-1 border-border/50`, icon circle (`p-4 bg-primary/10 rounded-full mb-6` with `h-8 w-8 text-primary`):
    1. `Calendar` — **Event Management**: `"Discover and register for campus events, workshops, and cultural fests with digital ticketing."`
    2. `Users` — **Societies & Clubs**: `"Explore student organizations, join clubs, and connect with like-minded peers."`
    3. `Briefcase` — **Placement Hub**: `"Access job listings, internships, and career resources all in one place."`
    4. `BookOpen` — **Resource Center**: `"Study materials, academic calendars, and important documents at your fingertips."`
- **Section 3 — Split Showcase (`py-20 md:py-28 max-w-6xl grid md:grid-cols-2 gap-12 items-center`):**
  - Left: `h2` `"Built for students, by students"`, body copy, 4 `CheckCircle` list items (`Digital event tickets with QR codes`, `Personalized dashboard for your activities`, `Real-time notifications and updates`, `Connect with campus community`).
  - Right: `h-[400px] rounded-2xl bg-card shadow-2xl border border-border/50` with subtle `from-primary/5 to-purple-500/5` gradient wash, `CamporaMark size="xl"` inside `rounded-3xl p-3 bg-primary/10 border border-primary/20` halo, `BrandLogo size="lg"`, caption `"Your university operating system, reimagined."`, and 5 decorative `h-1.5 w-1.5 rounded-full bg-primary/30` dots.
- **Footer (`bg-card border-t py-10`):** Top row `BrandLogo size="md"` + links `Privacy Policy` (`/privacy`), `Terms of Service` (`/terms`), `FAQ` (`/faq`); bottom hairline-separated copyright `© {year} Campora OS. All rights reserved.`

#### Legal & Help Pages — `/faq`, `/privacy`, `/terms`
All share the exact same shell: `min-h-screen bg-background flex flex-col`, `h-16 border-b bg-card/80 backdrop-blur` header (`BrandLogo size="md"` left, `Back to Home` ghost button right), `<main className="flex-1 container mx-auto max-w-3xl px-4 py-10">`, single `Card className="border"` with primary icon + uppercase eyebrow (`text-xs font-semibold uppercase tracking-wider`) + `CardTitle text-3xl font-headline`.
- **`/faq`:** `HelpCircle` + `"Help & Guides"` + `"Frequently Asked Questions"` + collapsible Radix `Accordion` with 5 items (Sign in, Digital event tickets/QR, Demo Checkout, Demo Email Outbox, Role assignment).
- **`/privacy`:** `ShieldCheck` + `"Campus Data Protection"` + `"Privacy Policy"` + 3 numbered sections (`1. Information We Collect`, `2. Role-Based Access & PII Isolation`, `3. Demo Mode Services`).
- **`/terms`:** `FileText` + `"Campus Platform Guidelines"` + `"Terms of Service"` + 3 numbered sections (`1. Acceptable Campus Use`, `2. Events, Societies & Placements`, `3. Account Administration`).

---

### 11.3 Authentication Screens (`max-w-md` Centered Card Shell)

#### Sign In — `/login` (`src/app/login/page.tsx`) — 3 Sequential Steps
- **Common wrapper:** `relative flex min-h-screen items-center justify-center bg-background p-4`, `Card className="w-full max-w-md border"`, centered `BrandLogo size="lg"`.
- **Step 1: `credentials` (Default)**
  - Top-left absolute button: `Back to Home` (`ghost`, `ArrowLeft` → `/`).
  - Title: `"Sign in to {university.shortName || university.name || 'Campora OS'}"`
  - Description: `"Sign in directly with Google / College SSO, or use Email & Password with 6-digit OTP verification."`
  - **Option 1 (Top — SSO):** Full-width `outline h-11` button (`KeyRound` icon): `"Continue with {matchedSSO.providerName}"` or `"Continue with College SSO (Google)"`, followed by helper caption with `ShieldCheck` icon explaining instant sign-in with no email OTP required.
  - Divider: Horizontal rule with centered uppercase `"Or Email & Password"`.
  - **Option 2 (Email Form):** Optional amber warning banner (`border-amber-500/40 bg-amber-500/10 text-xs`) if email auth unavailable. Fields: `Email / Institutional ID`, `Password` (with inline `Forgot password?` link → `/forgot-password`). Primary full-width submit (`h-10 font-semibold`): `Mail` + `"Continue with Email & OTP"`.
  - Footer (`border-t bg-muted/30 p-5 rounded-b-lg`): `"Don't have an account? Create an Account"` (→ `/signup`).
- **Step 2: `verify-otp` (Temporary On-Screen 6-Digit OTP)**
  - Icon circle (`mx-auto h-11 w-11 rounded-full bg-primary/10 text-primary`): `ShieldCheck`.
  - Title: `"Enter Temporary 6-Digit OTP"`
  - Description: `"Verification code generated for {maskedEmail}."`
  - On-screen OTP preview box (`rounded-lg border bg-muted/40 p-3 text-xs`): displays optional delivery note + inner `bg-background border rounded-md px-3 py-2.5` row showing `"Temporary On-Screen OTP"`, large monospace code (`text-lg font-bold tracking-widest text-primary`), and `Fill Code` (`secondary sm h-8 text-xs`).
  - Form: Label `6-Digit OTP`, centered numeric input (`font-mono text-xl tracking-[0.4em] h-12`, placeholder `000000`, `maxLength=6`), submit `ShieldCheck` + `"Verify OTP & Continue"`.
  - Secondary actions row: `Resend 6-Digit OTP` (`outline flex-1 h-9 text-xs`) + `Back to Login` (`ghost h-9 text-xs`).
- **Step 3: `change-password` (First Login With Admin-Issued Temp Password)**
  - Title: `"Create Your New Password"`
  - Description: `"You signed in with a temporary password for {email} ({role}). Set a new personal password to continue."`
  - Form: `New Password` + `Confirm New Password` (`minLength={6}`), submit `KeyRound` + `"Save Password & Continue"`.

#### Student Sign Up — `/signup` (`src/app/signup/page.tsx`)
- Top-left `Back to Home` (`ghost`).
- Title: `"Student Sign Up"`; Description: `"Create your {university.shortName || university.name} Student account with College SSO or Email Registration. Staff & admin roles are assigned by an administrator."`
- **Option 1 (Top — SSO):** `outline h-11` button (`KeyRound`): `"Sign up with {matchedSSO.providerName}"` or `"Sign up with College SSO"` + `ShieldCheck` auto-detection caption.
- Divider: `"Or Email Registration"`.
- **Option 2 (Email Form):** Optional amber unavailable banner; fields `Full Name` (`Alex Johnson`), `Email` (`name@{domain}`), `Password` (`Min. 6 characters`). Submit `Mail` + `"Create Account"`.
- Footer (`border-t bg-muted/30 p-5 rounded-b-lg`): `"Already have an account? Sign In"` (→ `/login`).

#### Forgot Password — `/forgot-password` (`src/app/forgot-password/page.tsx`)
- Centered `Card className="w-full max-w-md"`.
- Title: `"Forgot Your Password?"`; Description: `"No problem. Enter your email address below and we'll send you a link to reset it."`
- Form: `Email` input (`m@example.com`). Footer stack: full-width `Send Reset Link` + `Back to Log In` (`ghost` with `ArrowLeft`).

---

### 11.4 Role Dashboards (`/dashboard/[[...role]]`) — All 8 Roles

#### 1. Student Dashboard — `/dashboard` (`StudentDashboardView.tsx`)
- Container: `max-w-7xl mx-auto p-4 md:p-8 space-y-6`.
- **Header (`border-b pb-5`):** Left: `"Welcome back, {firstName}"` (`text-2xl md:text-3xl font-headline font-bold`) + `"{university.name} · {department} · {studentId}"`. Right: Readiness widget (`w-full md:w-80 border rounded-lg p-3.5 bg-card`): `"Career & Profile Readiness"`, `{profileCompletion}%` (`text-primary font-bold tabular-nums`), `Progress h-2`, caption (`Add skills & resume` / `Profile complete`) + `Update Profile` link (`/profile?tab=career`).
- **4-Column KPI Strip (`sm:grid-cols-2 lg:grid-cols-4`):**
  1. `Registered Events` (`Ticket`) — caption `"{n} waitlisted"`
  2. `Joined Societies` (`Users`) — caption `"Active organizations"`
  3. `Job Applications` (`Briefcase`) — caption `"{n} in interview/offer"`
  4. `Support Queries` (`FileText`) — caption `"Open campus tickets"`
- **Middle Asymmetric Split (`lg:grid-cols-3`):**
  - Left (`lg:col-span-2`): **Upcoming Event Tickets** (`Browse Events` outline button → `/events`). Divided list rows with `bg-primary/10 p-2 rounded-md` `Calendar` icon, event title, `{status} · Ticket {code}`, and `View Pass` button. Empty: `"No registered events yet."` + `Discover Campus Events` button.
  - Right (`1 col`): **Campus News** (`All` ghost link → `/announcements`). Shows category (`text-destructive` + `ShieldAlert` for Emergency/Urgent, else `text-primary`) + `MMM d` date, `line-clamp-1` title, `line-clamp-2` body. Empty: `Megaphone` + `"No announcements posted yet."`
- **Bottom 2-Column Split (`md:grid-cols-2`):**
  - Left: **Placement Tracker** (`Job Board` button → `/placements`), rows show job title, company, status (`text-xs font-semibold text-primary`). Empty message about browsing internships.
  - Right: **My Societies & Clubs** (`Explore` button → `/societies`), rows show club name, `{memberCount} members`, `View` ghost button. Empty message about applying to join organizations.

#### 2. Admin Dashboard — `/dashboard/admin` (`AdminDashboardView.tsx`)
- Container: `flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto`.
- **Header:** Left: `h-12 w-12 rounded-xl` institution logo (or `Building2` inside `bg-primary/10 border`), `"{university.name} — Admin"`, tagline/subtitle. Right: `Customize Branding` (`outline`, `Paintbrush` → `/admin/university`) + `Manage Roles` (`lg`, `UserPlus` → `/admin/users`).
- **4-Column KPI Strip (`md:grid-cols-2 lg:grid-cols-4`):**
  1. `College Members` (`Users`) — `"Students, faculty & staff"`
  2. `Pending Approvals` (`ShieldCheck`) — `"Awaiting review"`
  3. `Open Support` (`LifeBuoy`) — underlined link `"Tickets needing attention"` (→ `/admin/support`)
  4. `Campus Status` (`Activity text-green-500`) — value `{status || 'Active'}` (`text-green-500`) + `font-mono` `{domain}`
- **Middle Split (`md:grid-cols-3`):**
  - Left (`md:col-span-2`): **Campus Management Tools** — 2×2 / 4-col icon tile grid (`rounded-lg border p-4 hover:bg-accent`): `Users & Faculty` (`/admin/users`), `Notices & Alerts` (`/announcements`), `University Branding` (`/admin/university`), `Analytics` (`/admin/analytics`).
  - Right (`1 col`): **Approval Queue** — rows with name, role (`text-[10px]`), approve (`Check text-green-500 h-8 w-8 outline`) & deny (`X text-destructive h-8 w-8 outline`). Empty: `"Queue is clear."`
- **Bottom Full-Width (`md:col-span-3`):** **Campus Activity Snapshot** — live single-item feed rows (`Announcement Broadcasted` w/ blue `Megaphone`, `New Event Created` w/ green `Calendar`, `Job Posting Live` w/ orange `Briefcase`) + relative timestamp. Empty: `"No recent campus activity recorded."`

#### 3. SuperAdmin Command Center — `/dashboard/super-admin` (`SuperAdminDashboardView.tsx`)
- Container: `flex-1 flex flex-col gap-4 p-4 lg:gap-6 lg:p-6 overflow-auto`.
- **Header:** Left: `h-12 w-12 rounded-xl` logo tile, `"Super Admin Command Center"`, `"Campus-wide governance for {university.name}"`. Right: `Institution Details` (`University` icon → `/admin/university`).
- **4-Column KPI Strip (`md:grid-cols-2 lg:grid-cols-4`):**
  1. `Total Active Users` (`Users`) — `"students, faculty & staff"`
  2. `Institution` (`Building2`) — `{shortName || name}` (`text-lg truncate`) + link `"Customize branding & domain"`
  3. `Open Tickets` (`LifeBuoy`) — link `"Require attention"` (→ `/admin/support`)
  4. `Pending Approvals` (`ShieldCheck`) — `"Awaiting review"`
- **Middle Split (`md:grid-cols-3`):**
  - Left (`md:col-span-2`): **Management Tools** — 4 icon tiles: `Users & Admins`, `Announcements`, `University Details`, `Analytics`.
  - Right (`1 col`): **Pending Requests** — rows with name, email, `outline` role badge, approve button (`border-green-500 text-green-500 hover:bg-green-500 hover:text-white`) and deny button (`variant="destructive"`). Empty: `"No pending requests."`
- **Bottom 2-Column Split (`md:grid-cols-2`):**
  - Left: **Recent Support Tickets** (max 3) — title + `by {studentName}`, `{category} • Submitted {relative}`, status badge, `View Details` button (`/admin/support?ticketId=...`), plus `"View all tickets"` link when > 3.
  - Right: **System Status & Alerts** (`Siren text-destructive`) — `Textarea` (`min-h-[100px]`, `"Type your emergency alert message here..."`) + full-width `variant="destructive"` `"Send Emergency Alert"` button.

#### 4. Faculty Dashboard — `/dashboard/faculty` (`FacultyDashboardView.tsx`)
- Container: `flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto`.
- **Header:** `"Faculty Dashboard"`, `"{university.name} · Manage your announcements, resources, and student queries."`, right CTA `Upload Resource` (`size="lg"`, `PlusCircle` → `/resources`).
- **4-Column KPI Strip:** `Active Queries` (`LifeBuoy` — `"Assigned to you"`), `Resources Uploaded` (`BookOpen` — `"Available to students"`), `Announcements` (`Megaphone` — `"Broadcasted lately"`), `My Courses` (`Users` — live Firestore count, `"Active course rosters"`).
- **2×2 / Spanning Grid (`md:grid-cols-2`):**
  - **My Announcements** (`View All` → `/announcements`): rows with title, `secondary` category badge, `line-clamp-2` body. Empty: `"No announcements posted yet."`
  - **Student Queries** (`Manage` → `/support`): Academic open tickets with title, `By {studentName}`, status badge. Empty: `"All caught up! No pending queries."`
  - **Uploaded Resources** (`md:col-span-2`, `Manage Catalog` → `/resources`): 3-column mini-card grid with `FileText text-primary`, `line-clamp-1` title, category, relative upload timestamp, and `FileUp` ghost icon button.

#### 5. Placement Officer Console — `/dashboard/placement` (`PlacementOfficerDashboardView.tsx`)
- Container: `max-w-7xl mx-auto p-4 lg:p-8 space-y-6`.
- **Header (`border-b pb-5`):** `"Placement Officer Console"`, subtitle, right CTA `Post Opportunity` (`PlusCircle`).
  - **Post Job or Internship Dialog (`max-w-lg`):** 2-col `Job Title` / `Company`; 3-col `Department` (`Computer Science`, `Electrical`, `Mechanical`, `Business`), `Type` (`Full-Time`, `Internship`, `Part-Time`), `Location`; 3-col `Min Salary ($)`, `Max Salary ($)`, `Deadline` (`date`); `Company Description` (`Textarea`), `Role Requirements` (`Textarea`). Footer: `Cancel` / `Publish Listing`.
- **4-Column KPI Strip:** `Active Listings` (`Briefcase`), `Total Applicants` (`Users`), `Partner Companies` (`Building2`), `Offer Conversion` (`UserCheck`, `%`).
- **3 Tabs:**
  - `Job Postings`: Divided list (`{title} · {company}` in primary, dept/location/type/relative time, right `{n} Applicants`).
  - `Candidate Pipeline ({n})`: **5-column Kanban board** (`md:grid-cols-2 lg:grid-cols-5`) for `Applied` → `Screening` → `Interview` → `Offered` → `Rejected`. Each stage card has header title + count and nested cards (`rounded-md p-2.5 text-xs bg-card`) with candidate name, job title, optional green `offerSalary`, and `Manage Stage` (`outline w-full h-7 text-xs`). Empty column shows `"Empty"`.
  - `Mock Interviews ({n})`: Rows with `{studentName} · {topic}`, schedule & target company, status; if `Scheduled`, inline feedback `Input` + `Complete & Send` button.
- **Manage Candidate Dialog:** Title `"Manage Candidate: {userName}"`, description `{jobTitle} ({userEmail})`, `Pipeline Stage` select, `Interview Date & Time` (`datetime-local`), `Interviewer Feedback` textarea; conditional 2-col `Offer Package` + `Offer Letter URL` when stage is `Offered`. Footer: `Cancel` / `Save & Notify Student`.

#### 6. Society Head Console — `/dashboard/society` (`SocietyHeadDashboardView.tsx`)
- Container: `max-w-7xl mx-auto p-4 md:p-8 space-y-6`.
- **Header (`border-b pb-5`):** `{society.name || 'Society Console'}`, subtitle, right actions `View Public Profile` (`outline` → `/societies/{id}`) + `Create Club Event` (`PlusCircle` → `/events/create`).
- **4-Column KPI Strip:** `Total Members` (`Users`), `Club Events` (`Calendar`), `Pending Reviews` (`UserPlus`), `Open Roles` (`Briefcase`).
- **Unlinked Empty State Card:** `"No Organization Linked"` + `Go to Societies Directory` button.
- **4 Tabs:**
  - `Events & Roster` (`md:grid-cols-2`): Left **Recent Club Events** (title, date, `Manage` → `/events/{id}`); Right **Member Roster & Roles** (monospace UID + `Select w-32 h-8`: `Owner`, `Admin`, `Officer`, `Member`).
  - `Membership Requests ({n})`: Applicant name/email, status, Q&A answers; pending rows show `Approve` (`Check text-green-600`) & `Decline` (`X text-destructive`).
  - `Recruitment ({n})` (`lg:grid-cols-3`): Left (`h-fit`) **Post Club Position** form (`Role Title`, 2-col `Team`/`Deadline`, `Responsibilities`, `Post Role`); Right (`lg:col-span-2`) **Recruitment Pipeline** rows with `Shortlist`, `Schedule Interview`, `Accept`, `Reject` (ghost destructive).
  - `Profile Editor`: Full-width card form (`Description`, 2-col `Mission Statement`/`Club History`, 2-col `Achievements`/`Custom Membership Questions`, 2-col `Website URL`/`Instagram URL`, `Save Organization Profile`).
- **Schedule Recruitment Interview Dialog:** `Interview Date & Time` (`datetime-local`), `Room or Video Link`, `Cancel` / `Send Interview Invite`.

#### 7. Events Organizer Dashboard — `/dashboard/organizer` (`EventsOrganizerDashboardView.tsx`)
- Container: `flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto`.
- **Header:** `"Events Dashboard"`, `"Central hub for university event planning and analytics."`, right CTA `Create Global Event` (`size="lg"`, `PlusCircle` → `/events/create`).
- **4-Column KPI Strip:** `Total Events` (`Calendar` — `"Active across campus"`), `Total Registrations` (`Users` — `"Global student sign-ups"`), `Attendance Rate` (`TrendingUp` — `%`), `Community Rating` (`BarChart3` — `{avgRating}/5.0`, `"Based on {n} reviews"`).
- **Asymmetric Split (`md:grid-cols-3`):**
  - Left (`md:col-span-2`): **Active & Draft Events** — bordered rows with title, status badge (`default` if `Published`, `outline` else, `text-[10px]`), truncated description, centered `{n} Signed up` stat, and `Manage` button (→ `/events/{id}`).
  - Right (`1 col`): **Category Trends** — stacked horizontal bar rows (`h-2 bg-muted rounded-full`, `bg-primary` fill) sorted descending by count with `{name} ({count})` and `{percent}%`. Footer note: `"Real-time data from campus events."`

#### 8. Library Head Console — `/dashboard/library` (`LibraryHeadDashboardView.tsx`)
- Container: `flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto`.
- **Header:** `"Library Console"`, `"Catalog management and resource archival oversight."`, right CTA `Add to Catalog` (`size="lg"`, `PlusCircle` → `/resources`).
- **4-Column KPI Strip:** `Total Materials` (`BookOpen`), `Recent Adds` (`History`, `+{n}` past 7 days), `Categories` (`ListFilter`), `System Status` (`CheckCircle text-green-500`, `"Live"` / `"Catalog synchronized"`).
- **Grid (`md:grid-cols-2`):**
  - Top full-width (`md:col-span-2`): **Recently Added Materials** (`View Catalog` → `/resources`) — up to 5 rows with `FileText text-primary`, title, `{category} • Uploaded by {uploadedBy}`, and `outline` date badge (`PPP`).
  - Bottom left: **Resource Distribution** — two `h-2` progress bars: `Study Materials` (`bg-blue-500`) and `Official Documents` (`bg-orange-500`) with bold percentages.
  - Bottom right: **Recent Activity Snapshot** — up to 3 rows with `h-8 w-8 rounded bg-muted` initial tile, `"{uploadedBy} uploaded {title}"`, and timestamp (`p, MMM d`).

---

### 11.5 Admin Modules (`/admin/[[...section]]`) — All 5 Views

Every Admin view opens with `AppHeader` + nested back header (`Button variant="outline" size="icon" h-8 w-8` with `ArrowLeft` returning to role dashboard).

#### 1. User & Role Management — `/admin/users` (`UserManagementView.tsx`)
- Title: `"User & Role Management"`, subtitle for `{university.name}`.
- Main Card `"Members in {university.name}"` with top-right `Assign User Role` button (`PlusCircle`).
- **5-Column Table:** `Name` | `Email` | `Role` (`secondary` badge + club subtitle for `Society Head`) | `Status` (`Active` default, `Pending` secondary, `Denied` destructive; optional `"Awaiting first sign-in"` micro-note) | `Actions` (right-aligned icon buttons: `Mail` send setup/reset, `Edit`, `Trash2` destructive).
- **4 Dialogs:**
  - *Assign Role & Create Account:* `Full Name`, `Email`, `Role` select (conditional `Society Name` input when `Society Head`), `Temporary Password` (`KeyRound`, input + `RefreshCw` auto-generate + `Copy`), helper note about `/login`, `Cancel` / `Create Account & Send Setup`.
  - *Edit User: `{name}`:* Same fields + optional `Set / Reset Temporary Password`, `Cancel` / `Save Changes`.
  - *Delete Confirmation:* `"Are you sure?"`, `Cancel` / `Delete` (`destructive`).
  - *Account Ready Summary (`max-w-lg`):* `CheckCircle2 text-green-600`, summary box (`bg-muted/30 rounded-lg border p-3.5`) displaying Email (`font-mono text-xs`), Assigned Role badge, and Temporary Password `<code>` + copy button; optional amber provider note; green default-approved notice + Demo Email Outbox hint; footer: `Copy Welcome Email`, `Open in Mail App` (`mailto:`), `Done`.

#### 2. Support Ticket Management — `/admin/support` (`SupportManagementView.tsx`)
- Title: `"Support Ticket Management"`, card `"Manage Support Tickets"`.
- **7-Column Table:** `Ticket ID` (`#{id.slice(0,5)}`) | `Subject` | `Student` | `Category` (`outline` badge) | `Submitted` (`PPP`) | `Status` (`Open` default / `In Progress` secondary / `Closed` outline) | `Actions` (`Eye`, `Edit`, `Trash2` destructive).
- **3 Dialogs:** *Ticket Details* (read-only metadata + `bg-muted rounded-md p-3` description), *Edit Ticket* (`Subject`, `Description`, `Status` select: `Open`/`In Progress`/`Closed`), *Delete Confirmation* (`Cancel` / `Delete`).

#### 3. Analytics Overview — `/admin/analytics` (`AnalyticsOverviewView.tsx`)
- Container: `max-w-6xl mx-auto p-4 lg:p-8 gap-6`.
- Title: `"System Analytics — {name}"` (SuperAdmin) or `"{name} Analytics"` (Admin).
- **4-Column KPI Strip:** `Total Users`/`Registered Users` (`Users`), `Events & Passes` (`Calendar`), `Societies & Jobs` (`Briefcase`), `Support Queue` (`LifeBuoy`).
- **Main Chart Card:** Title `BarChart3 text-primary` `"Engagement Metrics"`, Recharts `BarChart` inside `h-[360px] pt-4 border-t` (`CartesianGrid strokeDasharray="3 3" opacity={0.2}`, `XAxis` metrics: Users, Events, Registrations, Clubs, Jobs, Tickets; `YAxis allowDecimals={false}`; `Tooltip`; `Bar fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}`).

#### 4. Admin Settings — `/admin/settings` (`AdminSettingsView.tsx`)
- Container: `max-w-5xl mx-auto p-4 lg:p-8 gap-6`.
- Title: `"Admin Settings"`; subtitle on Email-Domain Discovery SSO.
- **5-Column Asymmetric Split (`lg:grid-cols-5`):**
  - Left (`lg:col-span-3`): **Add / Edit Campus Domain SSO Mapping** (`KeyRound`) — bordered `Switch` row (`Active for Login Discovery`), 2-col `College Email Domain` + `Identity Provider Type` (`Google Workspace`, `Microsoft Entra ID`, `Custom SAML 2.0`, `Custom OpenID Connect`), `Display Name`, conditional `Microsoft Tenant ID` or 2-col `Firebase Provider Slug` (with `font-mono` preview) + `IdP Metadata / Discovery URL`; footer `New Domain` (editing only) + `Save Domain Rule` (`Save`).
  - Right (`lg:col-span-2`): **Configured SSO Domains ({n})** (`Globe`) — cards showing `font-mono @domain`, provider label, `Active`/`Paused` badge, and footer `Edit`, `Pause`/`Enable`, `Trash2`. Empty state inside `border border-dashed rounded-md`.
- **Bottom Card — System Preferences:** Two `Switch` rows (`Automated Event Email Confirmations`, `Enable Detailed Audit Logs`, both `defaultChecked`).

#### 5. University Branding & Details — `/admin/university` (`UniversityDetailsView.tsx`)
- Container: `max-w-5xl mx-auto p-4 lg:p-6 gap-6`.
- Title: `"University Branding & Details"`, right CTA `Edit Details` (`Edit`).
- **2-Column Grid (`md:grid-cols-2`):**
  - Left Card: `h-12 w-12 rounded-xl` logo tile, institution name + tagline + `Active`/`Inactive` badge; uppercase micro-label grid for `Navbar Short Name`, `Establishment Year`, `Official Email Domain` (`font-mono text-primary`).
  - Right Card: `Contact Information` (`MapPin text-primary`) with icon rows for Address, Phone, Email.
- **Edit Dialog (`max-w-xl max-h-[90vh] overflow-y-auto`):** Logo uploader box (`h-14 w-14 rounded-xl` preview + `Upload Logo` file button `max 600 KB` + `Remove` + paste URL input), 2-col form (`University / College Name`, `Navbar Short Name`, `Official Domain`, `Tagline / Motto`, `Establishment Year`, SuperAdmin-only `Campus Status` select, `Contact Phone`, `Contact Email`, `Campus Address`). Footer: `Cancel` / `Save Changes`.

---

### 11.6 Core Campus Module Screens

#### Events Directory — `/events` (`src/app/events/page.tsx`)
- Container: `max-w-7xl mx-auto p-4 lg:p-8 space-y-6`.
- **Header (`border-b pb-5`):** `"Campus Events"`, subtitle, staff-only CTA `Create Event` (`PlusCircle` → `/events/create`).
- **Filter Bar:** Search input (`max-w-md`, `"Search events, clubs, or topics..."`), category buttons (`All`, `Academic`, `Cultural`, `Sports`, `Social`, `Workshop`, `Other` — `h-8 text-xs`, active `default`, inactive `outline`), vertical divider, format toggles (`all`, `in-person`, `virtual` — active `secondary`, inactive `ghost`).
- **Loading Skeleton:** 4-col grid (`md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`) of `h-80 border rounded-lg bg-muted/40 animate-pulse`.
- **Tabs:** `Upcoming ({n})`, `Past ({n})`, staff-only `Drafts & Archived ({n})`.
- **`EventCard` (4-col grid):** `h-44` cover image (`object-cover`, fallback `/images/campus-event-tech.jpg`), metadata line (`{category} · {In-Person|Virtual|Webinar}` + amber status if not Published), `line-clamp-1 font-headline font-bold` title, `line-clamp-2` description, bordered logistics block (`CalendarIcon` date + `MapPin`/`Video` venue), footer row with bold tabular price (`Free` or `$XX.XX`) + `Register & Details` outline button.
- **Empty State:** Dashed bordered box with `CalendarIcon` (`h-8 w-8`).

#### Create Campus Event — `/events/create` (`src/app/events/create/page.tsx`)
- Container: `max-w-5xl mx-auto p-4 lg:p-8 gap-6`, back button (`h-8 w-8` → `/events`), title `"Create Campus Event"`.
- **5 Stacked Form Cards:**
  1. `Core Details & Lifecycle`: 2-col `Event Title` / `Organizing Society / Department`; 3-col `Category` / `Lifecycle State` (`Draft`, `Published`, `Archived`) / `Date & Time` popover calendar + time input; `Description & Agenda` textarea.
  2. `Venue, Virtual Streaming & Capacity` (`Video`): 2-col bordered checkbox cards (`Virtual / Hybrid Session`, `Webinar Registration Flow`); conditional Zoom/Teams + Embed URL **or** Building/Room inputs; 3-col `Ticket Price ($ USD)`, `Seat Capacity` (`0 = Unlimited`), `Enable Waitlist` switch card.
  3. `Cover Banner, Image Gallery & Promotional Materials` (`ImageIcon`): Preset banner select + custom URL input; 2-col dynamic lists for `Gallery Image URLs` and `Promotional Materials (Label + URL)`.
  4. `Custom Registration Form` (half-width): Add-field box (`Question Label`, type `Text`/`Dropdown`/`Checkbox`, options input for dropdown, `Required` checkbox, `Add Form Field`) + live removable field list.
  5. `Notifications & Reminders` (half-width): 3 `Switch` rows (`Send confirmation email & QR pass`, `24-hour reminder notification`, `1-hour reminder notification`) + `Search Tags` input.
- Bottom bar: `Cancel` (`outline`) + `Publish / Save Event` (`size="lg"`).

#### Event Details, Tickets & Check-In — `/events/[id]` (`src/app/events/[id]/page.tsx`)
- Container: `max-w-7xl mx-auto p-4 lg:p-8 space-y-6`.
- **Header (`border-b pb-5`):** Back button → `/events`, metadata eyebrow (`{category} · {society} · {status}`), `h1` event title, organizer-only `Publish` / `Archive` button.
- **Tabs (organizer sees all 4; student sees Overview & Feedback):**
  - `Overview & Registration` (`lg:grid-cols-3`): Left (`lg:col-span-2`) hero image (`h-64 md:h-80`), `About This Event`, optional `Topics`, conditional `Live Stream Room` (`aspect-video` iframe), optional `Event Gallery` (`sm:grid-cols-3 h-28`) and `Promotional Materials` links. Right sidebar: `Event Logistics` card (date/time, location/link, price, seats taken) + either `Registration Confirmed` / `On Event Waitlist` card (`border-primary/50 bg-primary/5`, buttons for QR pass & pending demo payment) **or** `Register for Event` form (Full Name, Email, dynamic custom fields, submit).
  - `Check-in & Roster ({n})` (`md:grid-cols-3`, organizer only): Left **QR Ticket Check-In** card (`font-mono` input + `Verify & Mark Attended`); Right (`md:col-span-2`) **Attendee & Waitlist Roster** (`Export CSV` button, rows with avatar, name, monospace email/code, `Promote to Confirmed` / `Check In` / green `Attended`).
  - `Analytics & Reminders` (organizer only): 4 KPI cards (`Confirmed Spots`, `Attendance Rate`, `Ticket Revenue`, `Avg. Rating`), 2:1 split with Recharts `BarChart` (`h-64`, `Participation Funnel`: Registered, Checked In, Waitlist) and `Event Reminders` card (`Send 24-Hour Reminder`, `Send 1-Hour Reminder`).
  - `Feedback ({n})` (`md:grid-cols-3`): Student left card `Rate This Event` (interactive 5-star row `amber-500`, review textarea, `Submit Review`); right card `Attendee Reviews ({avg} / 5.0)`.
- **Digital Event Pass Dialog (`sm:max-w-md`):** White QR container (`w-56 h-56` PNG via `qrcode`), attendee name, date, `CODE: ...` (`font-mono text-primary`), status line, `Save QR` + `Print Pass` buttons.
- **Temporary Demo Ticket Checkout Dialog (`sm:max-w-md`):** `CreditCard` icon, summary box (`bg-muted/30`: Event, Ticket Code, `VISA •••• 4242 · Demo Mode`, bold `Total Due`), `Pay Later` / `Complete Demo Payment ($XX.XX)`.

#### Societies & Clubs Directory — `/societies` (`src/app/societies/page.tsx`)
- Header: `"Societies & Clubs Directory"`, subtitle, staff-only `Register Organization` dialog (`Organization Name`, 2-col `Category`/`Cover Image`, `Description`, `Mission Statement`, `Create Society`).
- Filter bar: Search input + category buttons (`All`, `Technical`, `Cultural`, `Sports`, `Academic`, `Entrepreneurship`, `Social`).
- 4-col grid (`md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`): Cards with `h-40` cover image (fallback `/images/society-robotics.jpg`), category + green `Recruiting` flag, `line-clamp-1 font-headline` name, `line-clamp-3` description, footer with `Users` count + `Profile`/`Explore` button.

#### Society Profile — `/societies/[id]` (`src/app/societies/[id]/page.tsx`)
- Header: Back → `/societies`, `{category} · {memberCount} Members`, `h1` name, actions `Follow Updates`/`Following` + `Active Member` / `Application: {status}` / `Apply to Join` (opens onboarding Q&A dialog).
- Split (`lg:grid-cols-3`): Left (`lg:col-span-2`) hero banner card (`h-64`, `About Us`, optional `Mission` w/ `Target`, optional `History` w/ `History`), `Open Club Leadership & Recruitment Roles` (`Apply Role` opens motivation dialog), optional `Photo Gallery` (`sm:grid-cols-3 h-32`). Right sidebar: `Leadership Team`, `Achievements`, `Connect` (Website, Instagram, LinkedIn, Discord links), optional `Upcoming Club Events`.

#### Placement & Career Hub — `/placements` (`src/app/placements/page.tsx`)
- Header: `"Placement & Career Hub"`, actions `Resume & Portfolio` (`outline` → `/profile?tab=career`) + staff-only `Officer Console` (→ `/dashboard/placement`).
- **3 Tabs:**
  - `Job Board ({n})`: 5-col filter bar (`lg:grid-cols-5`: 2-col search input + `Department`, `Role Type`, `Salary Range` selects) above **6-Column Table** (`Role & Department` | `Company` | `Location & Type` | `Compensation` | `Deadline` | `Action`: `View & Apply` or application status).
  - `My Applications ({n})`: `My Application Pipeline` divided rows showing title, company, stage, optional interview date/offer/feedback, and `View Offer Letter` button.
  - `Interview Prep & Mock Booking`: Top `lg:grid-cols-2` split — Left **Book 1-on-1 Mock Interview** (2×2 inputs: `Target Company`, `Focus Area`, `Preferred Date & Time`, `Interviewer Track`, `Book Mock Session` + `Your Upcoming Sessions` list); Right **Video Interview Practice Studio** (`aspect-video bg-slate-950` live webcam preview with `MM:SS` monospace timer chip, rotating prompt card + `Next Prompt`, `Start/Stop Camera` + `Start 2m Timer`/`Pause Timer`, notes textarea). Bottom full-width **Partner Interview Preparation Guides** (`md:grid-cols-3` cards dynamically generated from active recruiting postings).
- **Company Profile & Job Apply Dialog (`max-w-xl`):** `h-36` company banner (fallback `/images/company-campus-hub.jpg`), `Company Overview`, `Qualifications & Requirements`, compensation/deadline line, `Close` / `Submit Application with Profile Resume`.

#### College News & Alerts — `/announcements` (`src/features/announcements/AnnouncementsView.tsx`)
- Header: Back button, `"College News & Alerts"`, staff-only `Post Announcement` dialog (`max-w-xl`: `Headline`, 2-col `Category`/`Target Audience`, 2-col `Schedule Publish`/`Expiration Date`, `Topics`, `Body Content` with `Highlight` & `Bullet` helper buttons).
- Top Split (`lg:grid-cols-3`): Left (`lg:col-span-2`) **Active Emergency & Priority Alerts** (`border-destructive/40` rows with acknowledgment counter + `Acknowledge` destructive button); Right **Emergency Contacts** (`Phone text-primary`, 4 directory rows from `EMERGENCY_DIRECTORY` with `font-mono` phone numbers).
- Topic bar (`border-y py-3`): `Follow Topics:` toggle buttons (`Academic`, `Administrative`, `Placements`, `Technology`, `Cultural`) + category `Select` (`w-44 h-8`).
- **4 Tabs:** `For You ({n})`, `All Updates ({n})`, `Unread ({n})`, `Bookmarked ({n})`.
- **Feed Cards (`md:grid-cols-2 lg:grid-cols-3`):** Emergency items use `border-destructive/60`; header shows `{category} · {targetAudience}` + date, `line-clamp-2` title, `line-clamp-3` body, footer with icon buttons (`Bookmark`, `Share2`, `Eye`, staff-only `Trash2`) + `Acknowledge` (if unacked emergency) + `Read More` (`max-w-2xl` article dialog with `Copy Share Link` & `Close`).

#### Resource Center — `/resources` (`src/app/resources/page.tsx`)
- Header: `"Resource Center"`, staff-only (`Faculty`, `Library Head`, `Admin`, `SuperAdmin`) `Add Resource` dialog (`Title`, 2-col `Resource Type`/`Category`, conditional `Subject`/`Course Code` for Study Material, `Description`, `File` input, live `Progress` bar while uploading).
- **Filters Card:** `Filter` icon + search input + `All Types` and `All Categories` selects (`w-full md:w-[180px]`).
- **2 Full-Width Tabs (`grid-cols-2`):**
  - `Study Materials`: 3-col card grid (`hover:shadow-md`), `line-clamp-2` title, `secondary` category badge + `by {uploadedBy}`, `line-clamp-3` description, footer with 5-star row `(4.0)` + `h-8 w-8` icon buttons (`Eye`, `Download`, staff-only `Edit`).
  - `Official Documents`: **4-Column Table** (`Title` | `Category` badge | `Date` | `Actions`: `Eye`, `Download`, staff-only `Edit` & `Trash2`).
- Staff Edit & Delete confirmation dialogs.

#### Support Center — `/support` (`src/app/support/page.tsx`)
- Header: Back button (`h-8 w-8`) + `"Support Center"`.
- **3-Column Split (`md:grid-cols-3 gap-8`):**
  - Left (`md:col-span-1`): **Create a New Ticket** (`Subject`, `Category`: `Academic`/`Technical`/`Library`/`Placements`/`General`, `Description`, full-width `Submit Ticket`).
  - Right (`md:col-span-2`): **My Tickets** — bordered rows with title, category + relative submitted time, description, and status badge (`Open`/`In Progress`/`Closed`). Empty: `"You haven't submitted any tickets yet."`

#### Profile, Career & Portfolio — `/profile` (`src/app/profile/page.tsx`)
- Container: `max-w-6xl mx-auto p-4 lg:p-8 space-y-6`.
- Header (`print:hidden`): Back button, `"Profile, Career & Portfolio"`, top-right `Save All Changes` (`Save`).
- **4 Tabs (`grid-cols-2 md:grid-cols-4 max-w-2xl print:hidden`):**
  - `Personal Info` (`md:grid-cols-3`): Left **Profile Photo** (`Avatar h-28 w-28 border`, upload + URL input); Right (`md:col-span-2`) **Personal & Contact Details** (`First Name`, `Last Name`, `Email`, `Phone`, read-only `Institution`, `Professional Headline`, `Address`, `Short Bio`); Full-width (`md:col-span-3`) **Sign-In Methods & Password** (linked provider chips + 3-col form to set/update password).
  - `Academic & Activities`: Full-width **Academic Details** (`Department`, `Student/Faculty ID`, `Year`, `Batch`, `GPA`); 2-col **Academic Achievements** + **Extracurricular Activities Tracker** (inline add input + removable lists).
  - `Resume & Portfolio`: Top 2-col **Resume / CV Attachment** (dashed dropzone `max 600 KB`) + **Skills & Endorsements** (add skill, upvote `ThumbsUp` counter, delete). Middle full-width **Interactive Resume Builder** (header template switcher: `Modern Template`, `Classic Academic`, `Technical Compact` + `Print / PDF` button; 2-col editor left & crisp white live resume preview right adapting `font-sans` / `font-serif` / `font-mono`). Bottom 2-col **Portfolio Projects** + **Certifications**.
  - `Preferences` (`md:grid-cols-2`): Left **News Feed Interests** (topic checkboxes); Right **Notification Channels** (3 checkboxes, `Enable Push` button, `Send Test Demo Email & Push` button).

#### Faculty Academic Modules
- **My Courses — `/faculty/courses` (`src/app/faculty/courses/page.tsx`):** Header with back button → `/dashboard/faculty`, `New Course` dialog (`Course Code`, `Course Name`, `Create Course`). Card with **3-Column Table**: `Course ID` | `Course Name` | `Actions` (`Roster` → `/faculty/students?courseId=...`, `Gradebook`).
- **My Students / Roster — `/faculty/students` (`src/app/faculty/students/page.tsx`):** Header with back button → `/faculty/courses`, conditional `Enroll Student` dialog (when `?courseId=` present: `Full Name`, `Email Address`). Card with search input + **5-Column Table**: `Student` (`Avatar h-8 w-8` + name) | `Email` | `Attendance` (`%`) | `Current Grade` (`secondary` badge) | `Actions` (`Message`, `Profile`).

---

## 12. Complete Route Index & Compact Stitch Summary

### Full Route Matrix (32 Routes / 34+ Views)

| Route | Screen / Module | Primary Shell | Access |
| :--- | :--- | :--- | :--- |
| `/` | Marketing Landing Page | Sticky Translucent Header + Sections + Footer | Public |
| `/faq` | Frequently Asked Questions | `max-w-3xl` Legal/Help Card + Accordion | Public |
| `/privacy` | Privacy Policy | `max-w-3xl` Legal Card | Public |
| `/terms` | Terms of Service | `max-w-3xl` Legal Card | Public |
| `/login` | Sign In *(3 steps: credentials, OTP, temp password)* | Centered `max-w-md` Card | Public |
| `/signup` | Student Sign Up | Centered `max-w-md` Card | Public |
| `/forgot-password` | Password Reset Request | Centered `max-w-md` Card | Public |
| `/dashboard` | Student Dashboard | `AppHeader` + `max-w-7xl` | Student |
| `/dashboard/admin` | Admin Dashboard | `AppHeader` + Full-Bleed | Admin |
| `/dashboard/super-admin` | SuperAdmin Command Center | `AppHeader` + Full-Bleed | SuperAdmin |
| `/dashboard/faculty` | Faculty Dashboard | `AppHeader` + Full-Bleed | Faculty |
| `/dashboard/placement` | Placement Officer Console | `AppHeader` + `max-w-7xl` | Placement Officer |
| `/dashboard/society` | Society Head Console | `AppHeader` + `max-w-7xl` | Society Head |
| `/dashboard/organizer` | Events Organizer Dashboard | `AppHeader` + Full-Bleed | Events Organizer |
| `/dashboard/library` | Library Head Console | `AppHeader` + Full-Bleed | Library Head |
| `/admin/users` | User & Role Management | `AppHeader` + Back Header + Table | Admin / SuperAdmin |
| `/admin/support` | Support Ticket Management | `AppHeader` + Back Header + Table | Admin / SuperAdmin |
| `/admin/analytics` | System Analytics (Recharts BarChart) | `AppHeader` + `max-w-6xl` | Admin / SuperAdmin |
| `/admin/settings` | Admin Settings (SSO Domain Discovery) | `AppHeader` + `max-w-5xl` | Admin / SuperAdmin |
| `/admin/university` *(alias `/univdetails`)* | University Branding & Details | `AppHeader` + `max-w-5xl` | Admin / SuperAdmin |
| `/events` | Campus Events Directory | `AppHeader` + `max-w-7xl` | Authenticated |
| `/events/create` | Create Campus Event (5-Card Form) | `AppHeader` + `max-w-5xl` | Staff |
| `/events/[id]` | Event Details, QR Pass, Demo Checkout & Check-In | `AppHeader` + `max-w-7xl` | Authenticated / Organizer |
| `/societies` | Societies & Clubs Directory | `AppHeader` + `max-w-7xl` | Authenticated |
| `/societies/[id]` | Society Profile & Leadership Recruitment | `AppHeader` + `max-w-7xl` | Authenticated |
| `/placements` | Placement & Career Hub (+ Video Practice Studio) | `AppHeader` + `max-w-7xl` | Authenticated |
| `/announcements` | College News & Alerts + Emergency Contacts | `AppHeader` + `max-w-7xl` | Authenticated |
| `/resources` | Resource Center (Study Materials + Official Docs) | `AppHeader` + Full-Bleed | Authenticated |
| `/support` | Support Center (Create + My Tickets) | `AppHeader` + Full-Bleed | Authenticated |
| `/profile` | Profile, Career, Resume Builder & Preferences | `AppHeader` + `max-w-6xl` | Authenticated |
| `/faculty/courses` | Faculty My Courses | `AppHeader` + Back Header + Table | Faculty |
| `/faculty/students` | Faculty Student Roster | `AppHeader` + Back Header + Table | Faculty |

### Quick Design Prompt for Google Stitch
Paste this compact block alongside any specific screen description from Section 11:
```text
Campora OS — Modern university operating system web app (Light + Dark modes).
Colors (Light): canvas #F5F8FF, cards/header #FFFFFF, text #1C2B4F, primary #004CFF, secondary/muted #E0E9FF, muted text #6075A4, accent #A55CFF, destructive #EF4444, borders #CCDAFF.
Colors (Dark): canvas #080C16, cards #0E1525, text #FAFAFA, primary #4D82FF, secondary/muted #141F38, muted text #A1ADC9, accent #B980FF, destructive #7F1D1D, borders #182543.
Fonts: Space Grotesk (500-700) for headings/brand, Inter (400-700) for UI/body, system monospace for codes/domains/OTPs; tabular-nums on all metrics, dates, counts, and prices.
Geometry: 1px hairline borders, 12px card/modal radius, 10px button/input radius, pill badges, minimal shadows (shadow-sm on cards; shadow-lg on modals/toasts).
Icons: Lucide stroke icons.
Shell: Sticky 64px top header (logo left, centered adaptive single-line nav with More overflow, right ThemeToggle + Notification Bell w/ red badge + Avatar menu); mobile left drawer Sheet; main content max-w-7xl with 4-col KPI strips, tabbed panels, bordered cards, and shadcn/ui tables/dialogs.
Brand mark: 40x40 rounded-square (#2563EB -> #4F46E5 -> #7C3AED diagonal gradient) with white "C" arc + horizontal bar and 3 connected nodes (#A5F3FC, #FFFFFF, #DDD6FE), paired with "Campora" + monospace "OS" badge.
```


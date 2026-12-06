# Project plan: Rail Jatri (BD railway ticketing)

This plan builds on [`README.md`](../README.md) and [`USECASE.MD`](../USECASE.MD). It records the
changes we made to the original spec and the order we build in. We build one module at a time and
review each module before starting the next.

## 1. Repositories

| Repo | Stack | Status |
|---|---|---|
| `railway-client` (this repo) | Next.js 16 (App Router), TypeScript, Tailwind v4, shadcn/ui on Base UI, Framer Motion | Module 1 in progress |
| `railway-server` (sibling folder, to be created in Module 2) | Express, MongoDB (Mongoose), Zod, JWT, bcrypt, multer, node-cron | Not started |

## 2. Changes to the original spec

| # | Change | Why |
|---|---|---|
| 1 | `middleware.ts` becomes **`proxy.ts`** | Next.js 16 renamed Middleware to Proxy. Proxy runs on the Node.js runtime. |
| 2 | **Express owns authentication.** Next.js verifies the same JWT for route guards and does not run Better Auth. | The README described two auth systems (Better Auth and Express JWT). Two systems mean two user stores that can drift apart. Google sign-in can be added in Express later with the `GOOGLE_CLIENT_*` keys. *To confirm in Module 2.* |
| 3 | The browser calls the API through a **Next.js rewrite** (`/api/*` to the Express server) | The httpOnly JWT cookie is then set on the frontend's own domain, so `proxy.ts` and Server Components can read it. |
| 4 | `NEXT_PUBLIC_IMGBB_API_KEY` becomes the server-only **`IMGBB_API_KEY`** in `railway-server/.env` | Any `NEXT_PUBLIC_*` value is bundled into browser JavaScript. That would expose the ImgBB key. |
| 5 | `STRIPE_SECRET_KEY` and `MONGO_URL` move to `railway-server/.env` | The client never talks to MongoDB or Stripe's secret API directly. |
| 6 | New public pages: **PNR status lookup** and **live train status** | Passengers often only need to check a ticket or a delay. Neither needs an account. |
| 7 | JWT payload contract: `{ sub, role, username, image?, stationId? }` | The navbar can show the user without an extra API call on every page. |
| 8 | Seat classes use Bangladesh Railway's ticket codes: `SHOVAN`, `S_CHAIR`, `F_SEAT`, `F_BERTH`, `SNIGDHA`, `AC_S`, `AC_B` | The README listed both `SHOVAN_CHAIR` and `S_CHAIR`, which are the same class, and it left out First Seat and First Berth. |
| 9 | Brand name **Rail Jatri** (no Bangladesh Railway logo or name as brand) | The site must not look like the official Bangladesh Railway portal. The footer carries a disclaimer. |

## 3. Roles

| Role | Created by | Home | Guarded paths |
|---|---|---|---|
| `customer` | Public registration | `/dashboard/customer` | `/dashboard/customer/*` |
| `operator` | Admin | `/dashboard/operator` | `/dashboard/operator/*` |
| `admin` | Database seed | `/dashboard/admin` | `/dashboard/admin/*` |

The role config lives in `lib/roles.ts`. Every menu per role lives in `lib/nav.ts`. `proxy.ts` sends a
signed-out visitor to `/login`, and sends a user who opens another role's dashboard back to their own.
The Express API checks role and ownership again on every request. The frontend guard is only for
user experience.

## 4. Modules

| # | Module | Frontend | Backend |
|---|---|---|---|
| **1** | **Foundation and public shell** | Design tokens, fonts, role config, `getSession()`, `proxy.ts` guard, role-aware navbar, hero with ticket search, home sections, footer, photo credits | — |
| 2 | Auth | Login, register (with ImgBB upload), logout, `/dashboard` redirect | Express bootstrap, User model, register/login/logout/me, upload route, admin seed, rate limiting |
| 3 | Dashboard shells | `DashboardShell`, sidebars per role, overview pages, profile and password pages | `/me` update, password change, dashboard stats stubs |
| 4 | Network setup (admin) | Stations, trains and coaches, routes and stops, trip scheduling | CRUD for stations, trains, routes, trips; seat inventory generation |
| 5 | Search | Search results, filters, trip details | Trip search, segment fare calculation |
| 6 | Seats and holds | Seat map, hold countdown, passenger details | Atomic segment holds, expiry cron |
| 7 | Payment | Checkout, "confirming payment" polling | Provider interface, Stripe and SSLCommerz sandbox adapters, webhook |
| 8 | Tickets | E-ticket with QR, PDF download, PNR lookup | Signed QR tokens, ticket endpoints |
| 9 | Cancellation | Cancel flow with refund preview | Refund tiers, provider refunds |
| 10 | Operator tools | Trip status, manifest, QR scanner, counter sales | Operator routes with station ownership checks |
| 11 | Admin tools | Rules, analytics, bookings and payments, trip cancellation | Rules, reports, bulk refunds |
| 12 | Polish | Bangla toggle, notifications, live status, Eid rush mode | Email, SSE, queue and rate limits |

## 5. Environment variables

The client reads only the variables in [`.env.example`](../.env.example). Secrets that the browser must
never see have no `NEXT_PUBLIC_` prefix. The server's variables are listed in the README and will get
their own `.env.example` in Module 2.

## 6. Demo data

Until the API exists, the home page reads demo data from `lib/data/*`. It uses real Bangladeshi
stations and intercity trains (for example Subarna Express 702, Parabat Express 709,
Silk City Express 753). Times and fares are approximate and labelled as demo. In Module 4 and
Module 5 these files are replaced by API calls with the same shapes.

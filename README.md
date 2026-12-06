# 🚆 BD Railway Ticketing Platform

A full-stack online train ticketing platform for Bangladesh. Passengers search trains, pick seats on a visual seat map, pay online and receive a QR e-ticket. Station staff run trips and validate tickets. Head office administers the whole network.

> **Project type:** Portfolio / learning project inspired by Bangladesh Railway's e-ticketing. It is not affiliated with Bangladesh Railway.

---

## Table of Contents

1. [Features](#features)
2. [User Roles](#user-roles)
3. [Tech Stack](#tech-stack)
4. [System Architecture](#system-architecture)
5. [Folder Structure](#folder-structure)
6. [Authentication and Authorization](#authentication-and-authorization)
7. [Registration Rules](#registration-rules)
8. [Database Design](#database-design)
9. [Seat Booking Logic](#seat-booking-logic)
10. [Payment](#payment)
11. [API Endpoints](#api-endpoints)
12. [Environment Variables](#environment-variables)
13. [Getting Started](#getting-started)
14. [Business Rules (Configurable)](#business-rules-configurable)
15. [Build Roadmap](#build-roadmap)
16. [Important Notes](#important-notes)

---

## Features

### Core
- Role-based system with three roles: **Customer, Operator, Admin**
- A **separate dashboard per role**, with automatic redirect after login
- Train search by origin, destination and date, with class, time and price filters
- Visual seat map with available, held and booked states
- **Segment-based seat booking** (a seat sold A → B can be resold B → D)
- **Temporary seat holds** (about 10 minutes) while the customer pays
- Online payment with a pluggable payment provider (Stripe for demo, local gateway for Bangladesh)
- QR-code e-ticket with a PNR, downloadable as PDF
- Cancellation with tiered refunds
- Email notifications for booking, delay and cancellation
- Profile image upload through **ImgBB**

### Bangladesh-specific
- Fares and totals in **BDT (৳)**
- Bangladeshi phone number validation (`01[3-9]XXXXXXXX`)
- Real station and train examples (Kamalapur, Airport, Chattogram, Sylhet, Rajshahi, Khulna)
- Real class types: Shovan, Shovan Chair, Snigdha, S_Chair, AC Seat, AC Berth
- Optional Bangla / English UI toggle
- Mobile-first, lightweight pages for slow connections

### Stretch goals
- Dynamic pricing as a train fills up
- Waitlist with notification on cancellation
- "Eid rush mode": sale windows, a waiting-room queue and per-user rate limits
- Real-time delay updates (SSE or WebSocket)

---

## User Roles

| Role | Created by | Dashboard | Summary |
|---|---|---|---|
| **Customer** | Public registration | `/dashboard/customer` | Searches, books, pays, cancels, downloads tickets |
| **Operator** | Admin only | `/dashboard/operator` | Station staff: updates trip status, views manifests, scans tickets, counter sales |
| **Admin** | Seeded in the database | `/dashboard/admin` | Head office: users, network setup, fares, rules, payments, analytics |

Public sign-up **always** creates a `customer`. Operators are created or promoted by an admin.

Full role details and flows are in [`USECASE.md`](./USECASE.md).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Frontend auth | Better Auth (session and forms), JWT in httpOnly cookie |
| Backend | Express.js, JWT authentication, role-based middleware |
| Database | MongoDB (Mongoose) |
| Payments | Stripe (demo/test) plus a pluggable adapter for SSLCommerz / bKash / Nagad |
| Image hosting | ImgBB API (uploaded through the backend) |
| Validation | Zod (shared schema on frontend and backend) |
| Forms | react-hook-form |
| Others | multer (file handling), bcrypt (password hashing), node-cron (cleanup jobs), qrcode (tickets) |

---

## System Architecture

```
┌──────────────────────────┐        ┌──────────────────────────┐
│  Next.js (frontend)      │  HTTP  │  Express API (backend)   │
│  - Role dashboards       │ ─────► │  - JWT verify            │
│  - Better Auth session   │ ◄───── │  - requireRole middleware│
│  - shadcn/ui             │        │  - Business logic        │
└──────────────────────────┘        └────────────┬─────────────┘
                                                 │
                 ┌───────────────┬───────────────┼───────────────┐
                 ▼               ▼               ▼               ▼
            MongoDB         ImgBB API    Payment Provider      Email (SMTP)
         (all app data)  (profile images) (Stripe / SSLCommerz)
```

**Principle:** the frontend route guard is for user experience only. The Express API checks the role and ownership on **every** protected route.

---

## Folder Structure

### Frontend (`/client`)

```
client/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   ├── (public)/
│   │   ├── page.tsx              # home + search
│   │   ├── search/
│   │   └── trains/[id]/
│   └── dashboard/
│       ├── page.tsx              # redirects by role
│       ├── customer/
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   ├── bookings/
│       │   ├── tickets/[pnr]/
│       │   └── profile/
│       ├── operator/
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   ├── trips/
│       │   ├── manifest/[tripId]/
│       │   ├── scanner/
│       │   └── counter-sales/
│       └── admin/
│           ├── layout.tsx
│           ├── page.tsx
│           ├── users/
│           ├── stations/
│           ├── trains/
│           ├── routes/
│           ├── trips/
│           ├── fares/
│           ├── bookings/
│           └── reports/
├── components/
│   ├── ui/                       # shadcn components
│   ├── dashboard-shell.tsx
│   ├── seat-map.tsx
│   └── ...
├── lib/
│   ├── roles.ts                  # role → home path map
│   ├── nav.ts                    # sidebar menu per role
│   ├── session.ts                # getSession() helper
│   └── validators.ts             # Zod schemas
├── middleware.ts                 # role-based route guard
└── .env.local
```

### Backend (`/server`)

```
server/
├── src/
│   ├── config/                   # db, env
│   ├── models/                   # User, Station, Train, Route, Trip, SeatInventory, Booking, Payment, Rules
│   ├── routes/                   # auth, upload, trips, bookings, payments, admin, operator
│   ├── controllers/
│   ├── middleware/
│   │   ├── auth.js               # verify JWT
│   │   ├── requireRole.js        # role check
│   │   └── ownership.js          # operator-owns-resource check
│   ├── services/
│   │   ├── seatService.js        # hold / confirm / release seats
│   │   ├── bookingService.js
│   │   ├── refundService.js
│   │   └── payment/
│   │       ├── PaymentProvider.js    # interface
│   │       ├── stripeProvider.js
│   │       └── sslcommerzProvider.js
│   ├── jobs/                     # cron: release expired holds
│   ├── utils/
│   └── app.js
├── server.js
└── .env
```

---

## Authentication and Authorization

1. User registers or logs in. The Express API verifies credentials and issues a **JWT** that contains `userId` and `role` (plus `stationId` for operators).
2. The JWT is stored in an **httpOnly cookie**.
3. After login, the user is redirected to their own dashboard:

```ts
// lib/roles.ts
export const roleHome = {
  customer: "/dashboard/customer",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
} as const;
```

4. Next.js `middleware.ts` blocks users from opening another role's dashboard (for example, a customer opening `/dashboard/admin`).
5. Express enforces permissions on every route:

```js
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: "Forbidden" });

// Operators may only touch trips of their own station
const ownTripOnly = async (req, res, next) => {
  const trip = await Trip.findById(req.params.id);
  if (req.user.role === "operator" &&
      trip.stationId.toString() !== req.user.stationId) {
    return res.status(403).json({ message: "Not your station" });
  }
  next();
};

router.patch("/trips/:id/status", auth, requireRole("operator", "admin"), ownTripOnly, updateStatus);
```

> **Cross-domain tip:** middleware can't read a cookie set by a different domain. Either run both apps under one domain or proxy API calls through Next.js `rewrites`.

> **Keep one source of truth for users:** MongoDB `users` is the main store. If you use Better Auth for the frontend session, configure it with extra fields (`username`, `phone`, `image`, `role`) so both sides agree.

---

## Registration Rules

NID is **not** used. Registration collects only:

| Field | Rule |
|---|---|
| Username | 3-20 characters, letters/numbers/underscore, unique |
| Email | Valid format, unique |
| Phone | Bangladeshi format `01[3-9]XXXXXXXX` (11 digits) |
| Profile image | Optional, JPG/PNG/WebP, max 2 MB, hosted on ImgBB |
| Password | Minimum 8 characters, stored as a bcrypt hash |
| Re-enter password | Must match password |

Shared Zod schema (use it on both the Next.js form and the Express API):

```ts
import { z } from "zod";

export const registerSchema = z
  .object({
    username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
    email: z.string().email(),
    phone: z.string().regex(/^01[3-9]\d{8}$/, "Invalid BD phone number"),
    image: z.string().url().optional(),
    password: z.string().min(8),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
```

### ImgBB upload (through the backend)

Never upload from the browser, because your API key would be exposed.

```
Browser ──(file)──► POST /api/upload ──(base64 + key)──► ImgBB ──(url)──► Browser
```

```js
router.post("/upload", upload.single("image"), async (req, res) => {
  const form = new FormData();
  form.append("image", req.file.buffer.toString("base64"));

  const r = await fetch(
    `https://api.imgbb.com/1/upload?key=${process.env.IMGBB_API_KEY}`,
    { method: "POST", body: form }
  );
  const json = await r.json();
  if (!json.success) return res.status(400).json({ message: "Upload failed" });

  res.json({ url: json.data.url });
});
```

Use multer `memoryStorage`, set a size limit and allow only image mime types.

---

## Database Design

MongoDB collections (Mongoose models):

### `users`
```js
{
  username, email (unique, lowercase), phone, image,
  password,            // bcrypt hash
  role: "admin" | "operator" | "customer",   // default: customer
  stationId,           // only for operators
  isActive: Boolean,   // admin can suspend
  createdAt
}
```

### `stations`
```js
{ name, nameBn, code, city, location: { lat, lng } }
```

### `trains`
```js
{
  name, number,
  coaches: [{
    code, class: "SHOVAN" | "SHOVAN_CHAIR" | "SNIGDHA" | "S_CHAIR" | "AC_SEAT" | "AC_BERTH",
    seatCount, layout   // seat labels, rows and columns
  }],
  isActive
}
```

### `routes`
```js
{
  name,
  stops: [{ stationId, order, arrivalOffsetMin, departureOffsetMin, distanceKm }]
}
```

### `trips`
A train running on a specific date.
```js
{
  trainId, routeId, date,
  status: "SCHEDULED" | "ON_TIME" | "DELAYED" | "CANCELLED" | "DEPARTED" | "ARRIVED",
  delayMinutes,
  stationId,            // owning station for operator access
  offlineQuota          // seats reserved for counter sales
}
```

### `seatInventory`
One document per trip and seat.
```js
{
  tripId, coachCode, seatNo, class,
  segments: [{
    fromIdx, toIdx,            // stop order indexes covered by this booking
    status: "HELD" | "BOOKED",
    bookingId,
    holdExpiresAt              // only for HELD
  }]
}
```

### `bookings`
```js
{
  pnr, userId, tripId,
  fromStationId, toStationId, fromIdx, toIdx,
  seats: [{ coachCode, seatNo, passengerName, passengerPhone, qrToken, used: Boolean }],
  totalAmount, currency: "BDT",
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "REFUNDED" | "EXPIRED",
  channel: "ONLINE" | "COUNTER",
  createdAt
}
```

### `payments`
```js
{
  bookingId, provider: "stripe" | "sslcommerz" | "cash",
  transactionId, amount, status: "PAID" | "FAILED" | "REFUNDED",
  refundAmount, refundedAt
}
```

### `rules` (admin settings)
```js
{
  fareTable: [{ class, baseFare, perKmFare }],
  refundTiers: [{ minHoursBeforeDeparture, refundPercent }],
  holdMinutes: 10,
  advanceBookingDays,
  maxSeatsPerBooking,
  serviceCharge
}
```

---

## Seat Booking Logic

### Segment-based availability

On route `A(0) → B(1) → C(2) → D(3)`, a booking from index `fromIdx` to `toIdx` blocks any other booking whose range **overlaps**. Two ranges overlap when:

```
existing.fromIdx < new.toIdx  AND  existing.toIdx > new.fromIdx
```

So A → B (0 to 1) and B → D (1 to 3) do not overlap, and the same seat can be sold twice.

### Atomic hold (prevents double booking)

Use one conditional update so two users can never grab the same seat:

```js
const held = await SeatInventory.findOneAndUpdate(
  {
    tripId, coachCode, seatNo,
    segments: {
      $not: {
        $elemMatch: {
          fromIdx: { $lt: toIdx },
          toIdx:   { $gt: fromIdx },
          $or: [
            { status: "BOOKED" },
            { status: "HELD", holdExpiresAt: { $gt: new Date() } }
          ]
        }
      }
    }
  },
  { $push: { segments: { fromIdx, toIdx, status: "HELD", bookingId, holdExpiresAt } } },
  { new: true }
);
if (!held) throw new Error("Seat no longer available");
```

When several seats are selected, hold them all and roll back the holds if any one fails.

### Hold lifecycle

1. Customer selects seats, a `PENDING` booking is created and seats are `HELD` for `holdMinutes`.
2. Payment succeeds, a webhook or callback confirms the booking and seats become `BOOKED`.
3. Payment fails or the time runs out, seats are released and the booking becomes `EXPIRED`.

> A MongoDB TTL index deletes whole documents, not array elements. So keep `holdExpiresAt` on the segment, treat expired holds as free in the query above, and run a `node-cron` job every minute to remove expired `HELD` segments and mark their bookings `EXPIRED`.

### Ticket QR

The QR payload is a **signed JWT** with `bookingId`, `seatNo` and `tripId`. On scan, the operator endpoint verifies the signature, checks the trip, rejects used or cancelled tickets, and then marks the seat as `used`.

---

## Payment

Because Stripe does not support businesses registered in Bangladesh as merchants, the project uses a **provider interface**:

```js
// PaymentProvider interface
class PaymentProvider {
  async createCheckout(booking) {}   // returns redirect URL
  async verifyPayment(payload) {}    // webhook or callback verification
  async refund(payment, amount) {}
}
```

| Adapter | Use for |
|---|---|
| `stripeProvider` | Demo, portfolio and test mode |
| `sslcommerzProvider` | Local production: bKash, Nagad, Rocket, Upay, local cards (BDT only), with a sandbox for testing |

Switch with an env variable: `PAYMENT_PROVIDER=stripe | sslcommerz`.

**Important:** confirm bookings only from the **server-side webhook or verified callback**, never from the frontend redirect. Handle expired checkout sessions by releasing the held seats.

---

## API Endpoints

### Auth and profile
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Authenticated |
| GET | `/api/me` | Authenticated |
| PATCH | `/api/me` | Authenticated |
| PATCH | `/api/me/password` | Authenticated |
| POST | `/api/upload` | Authenticated / Public (registration) |

### Search and trips
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/stations` | Public |
| GET | `/api/trips/search?from=&to=&date=` | Public |
| GET | `/api/trips/:id` | Public |
| GET | `/api/trips/:id/seats?from=&to=` | Public |

### Customer
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/bookings` | Hold seats, create a PENDING booking |
| POST | `/api/bookings/:id/pay` | Start payment |
| GET | `/api/bookings/me` | My bookings |
| GET | `/api/bookings/:pnr` | Ticket details |
| POST | `/api/bookings/:id/cancel` | Cancel and refund |
| POST | `/api/payments/webhook` | Payment provider webhook |
| GET | `/api/dashboard/customer` | Dashboard stats |

### Operator
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/operator/trips` | Trips at my station |
| PATCH | `/api/operator/trips/:id/status` | Update status and delay |
| GET | `/api/operator/trips/:id/manifest` | Passenger list |
| POST | `/api/operator/tickets/validate` | Scan QR and check in |
| POST | `/api/operator/counter-sales` | Offline booking |
| GET | `/api/dashboard/operator` | Dashboard stats |

### Admin
| Method | Endpoint | Description |
|---|---|---|
| GET/PATCH | `/api/admin/users` `/:id` | List, suspend, change role |
| POST | `/api/admin/operators` | Create operator |
| CRUD | `/api/admin/stations` | Stations |
| CRUD | `/api/admin/trains` | Trains and coaches |
| CRUD | `/api/admin/routes` | Routes and stops |
| CRUD | `/api/admin/trips` | Schedule trips |
| GET/PUT | `/api/admin/rules` | Fares, refund tiers, booking rules |
| GET | `/api/admin/bookings` | All bookings |
| GET | `/api/admin/payments` | All payments |
| POST | `/api/admin/bookings/:id/refund` | Manual refund |
| POST | `/api/admin/trips/:id/cancel` | Cancel trip and auto-refund |
| GET | `/api/dashboard/admin` | Analytics |

---

## Environment Variables

### Backend `/server/.env`
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/bd-rail
CLIENT_URL=http://localhost:3000

JWT_SECRET=change_me
JWT_EXPIRES_IN=7d
QR_SECRET=change_me_too

IMGBB_API_KEY=your_imgbb_key

PAYMENT_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password

SMTP_HOST=smtp.example.com
SMTP_USER=
SMTP_PASS=
```

### Frontend `/client/.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
BETTER_AUTH_SECRET=change_me
BETTER_AUTH_URL=http://localhost:3000
JWT_SECRET=change_me        # same as backend, for middleware verification
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
```

> Never commit `.env` files. Add them to `.gitignore`.

---

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- ImgBB API key (free at imgbb.com)
- Stripe test keys (and/or SSLCommerz sandbox credentials)

### Install and run

```bash
# 1. Clone
git clone <your-repo-url>
cd bd-rail

# 2. Backend
cd server
npm install
cp .env.example .env        # fill in values
npm run seed                # creates first admin + sample stations/trains
npm run dev                 # http://localhost:5000

# 3. Frontend (new terminal)
cd client
npm install
cp .env.example .env.local  # fill in values
npm run dev                 # http://localhost:3000
```

### Seed data (suggested)
- 1 admin account
- 8-10 stations (Kamalapur, Dhaka Airport, Chattogram, Sylhet, Rajshahi, Khulna, ...)
- 3-4 trains with coaches and 2-3 routes
- Trips for the next 7 days

### Test Stripe webhooks locally
```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

---

## Business Rules (Configurable)

Store every rule below in the `rules` collection so an admin can change it without code changes.

| Rule | Example default |
|---|---|
| Seat hold time | 10 minutes |
| Advance booking window | 10 days |
| Max seats per booking | 4 |
| Refund tiers | More than 48 h: 90%, 24-48 h: 50%, under 6 h: 0% |
| Service charge | Non-refundable flat fee per seat |
| Offline (counter) quota | Percentage of seats per trip |

> Real Bangladesh Railway rules (booking window, ticket limits, refund percentages, Eid non-refundable sales) differ by source and change during holidays. The values above are placeholders. Check the official portal and app before treating any of them as real.

### Status lifecycles

- **Booking:** `PENDING` → `CONFIRMED` → `CANCELLED` → `REFUNDED` (or `PENDING` → `EXPIRED`)
- **Trip:** `SCHEDULED` → `ON_TIME` / `DELAYED` → `DEPARTED` → `ARRIVED` (or `CANCELLED`)
- **Seat segment:** `HELD` → `BOOKED` (or released)

---

## Build Roadmap

| Phase | Goal | Deliverables |
|---|---|---|
| 1 | Auth and roles | Register, login, JWT cookie, `getSession()`, role redirect, middleware |
| 2 | Dashboard shells | `DashboardShell`, three layouts and sidebars, placeholder overview pages |
| 3 | Network setup (Admin) | Stations, trains and coaches, routes, trips |
| 4 | Search | Trip search API and search results page |
| 5 | Seat map and holds | Seat map UI, atomic hold, expiry cron job |
| 6 | Payment | Provider interface, Stripe adapter, webhook confirmation |
| 7 | Tickets | QR e-ticket, PDF download, operator scanner |
| 8 | Cancellation | Refund tiers, refund through provider |
| 9 | Operator tools | Trip status updates, manifest, counter sales |
| 10 | Admin tools | Rules page, analytics, manual refunds, trip cancellation |
| 11 | Polish | Notifications, Bangla UI, SSLCommerz adapter, Eid rush mode, tests |

**Tip:** finish Phase 1 and 2 first. Once the shell and routing exist, every later feature has a place to live.

---

## Important Notes

- **Stripe availability:** Stripe does not currently support businesses registered in Bangladesh as merchants. Use it for demo or test mode, and use a local gateway for real use.
- **Security:** hash passwords with bcrypt, keep JWTs in httpOnly cookies, validate all input with Zod, and rate-limit auth routes.
- **Authorization:** always check role and ownership in Express. The frontend guard is not security.
- **Privacy:** don't store full card data. Payment providers handle it.
- **Disclaimer:** this is an educational project. It is not an official Bangladesh Railway product.

---

## Documentation

- [`USECASE.md`](./USECASE.md): actors, use cases, flows and permission matrix

## License

MIT
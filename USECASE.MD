# Use Cases: BD Railway Ticketing Platform

This document describes who uses the system, what each role can do, and how the main flows work. It goes with [`README.md`](./README.md).

---

## 1. Actors

| Actor | Description |
|---|---|
| **Guest** | Not logged in. Can browse stations and search trains, and can register or log in. |
| **Customer** | A registered passenger. Books and manages tickets. |
| **Operator** | Station staff created by an admin and assigned to one station. Runs trips and validates tickets. |
| **Admin** | Head office user. Controls users, network, fares and rules. |
| **System** | Automated jobs and integrations: payment webhooks, seat-hold cleanup, notifications. |
| **Payment Provider** | External service (Stripe for demo, SSLCommerz / bKash / Nagad locally). |
| **ImgBB** | External service that hosts profile images. |

---

## 2. Use Case Overview

```mermaid
flowchart LR
  Guest([Guest])
  Customer([Customer])
  Operator([Operator])
  Admin([Admin])

  subgraph Public
    P1[Search trains]
    P2[View trip details]
    P3[Register]
    P4[Login]
  end

  subgraph Customer_Dashboard
    C1[Select seats]
    C2[Pay for booking]
    C3[View / download ticket]
    C4[View my bookings]
    C5[Cancel booking and refund]
    C6[Manage profile]
  end

  subgraph Operator_Dashboard
    O1[View my trips]
    O2[Update trip status]
    O3[View passenger manifest]
    O4[Scan and validate ticket]
    O5[Counter sale]
  end

  subgraph Admin_Dashboard
    A1[Manage users and operators]
    A2[Manage stations, trains, routes]
    A3[Schedule trips]
    A4[Set fares and rules]
    A5[View bookings and payments]
    A6[Manual refund / cancel trip]
    A7[View analytics]
  end

  Guest --> P1 & P2 & P3 & P4
  Customer --> P1 & P2 & C1 & C2 & C3 & C4 & C5 & C6
  Operator --> O1 & O2 & O3 & O4 & O5
  Admin --> A1 & A2 & A3 & A4 & A5 & A6 & A7
```

---

## 3. Permission Matrix

| Action | Guest | Customer | Operator | Admin |
|---|:-:|:-:|:-:|:-:|
| Search trains and view trip details | ✅ | ✅ | ✅ | ✅ |
| Register / log in | ✅ | | | |
| Book seats online | | ✅ | | ✅ |
| Counter sale (offline booking) | | | ✅ | ✅ |
| View own bookings and tickets | | ✅ | | ✅ |
| Cancel own booking | | ✅ | | ✅ |
| Update profile and password | | ✅ | ✅ | ✅ |
| Update trip status | | | ✅ (own station) | ✅ |
| View passenger manifest | | | ✅ (own trips) | ✅ |
| Scan and validate tickets | | | ✅ | ✅ |
| Manage stations, trains, routes, trips | | | | ✅ |
| Set fares, refund tiers, booking rules | | | | ✅ |
| Create operators, suspend users | | | | ✅ |
| View all bookings, payments, analytics | | | | ✅ |
| Manual refund, cancel a trip | | | | ✅ |

---

## 4. Common Use Cases (all logged-in roles)

### UC-01: Register
- **Actor:** Guest
- **Precondition:** Not logged in.
- **Main flow:**
  1. Guest opens the register page.
  2. Guest enters username, email, phone, password and re-entered password.
  3. Guest optionally picks a profile image; the file is sent to the backend, uploaded to ImgBB, and the returned URL is kept in the form.
  4. System validates all fields (username 3-20 chars and unique, email format and unique, phone `01[3-9]XXXXXXXX`, password at least 8 chars and matching).
  5. System hashes the password and creates a user with role `customer`.
  6. System logs the user in and redirects to `/dashboard/customer`.
- **Alternate flows:**
  - Validation fails: field-level errors are shown.
  - Email, username or phone already used: an error is shown.
  - ImgBB upload fails: the user may continue without an image.
- **Postcondition:** A new customer account exists.

### UC-02: Login and role-based redirect
- **Actor:** Customer, Operator, Admin
- **Precondition:** Account exists and is active.
- **Main flow:**
  1. User enters email (or username) and password.
  2. System verifies credentials and issues a JWT containing `userId` and `role` (plus `stationId` for operators), stored in an httpOnly cookie.
  3. System redirects the user to their own dashboard:
     - Customer → `/dashboard/customer`
     - Operator → `/dashboard/operator`
     - Admin → `/dashboard/admin`
- **Alternate flows:**
  - Wrong credentials: generic error "Invalid email or password".
  - Suspended account: login is refused with a clear message.
  - A user opens another role's dashboard by URL: middleware redirects them to their own dashboard, and the API returns `403` anyway.
- **Postcondition:** User is authenticated and sees the correct dashboard.

### UC-03: Logout
- **Actor:** Any logged-in user
- **Main flow:** User clicks logout, the system clears the cookie and redirects to `/login`.

### UC-04: Update profile
- **Actor:** Any logged-in user
- **Main flow:** User edits username, phone or profile image (new image goes through ImgBB), the system validates and saves.
- **Alternate flow:** Duplicate username or phone shows an error.

### UC-05: Change password
- **Actor:** Any logged-in user
- **Main flow:** User enters the current password, new password and re-entered new password, the system verifies and saves the new hash.
- **Alternate flow:** Wrong current password or mismatched new passwords shows an error.

---

## 5. Customer Use Cases

### UC-C1: Search trains
- **Actor:** Guest, Customer
- **Main flow:**
  1. User selects from-station, to-station and travel date.
  2. System returns matching trips with departure and arrival times, classes, fares and seats left.
  3. User filters by class, departure time or price.
- **Alternate flows:** No trains found shows an empty-state message. Date outside the advance booking window shows a message with the allowed range.

### UC-C2: View trip details
- **Actor:** Guest, Customer
- **Main flow:** User opens a trip and sees the stops with timings, status (on time, delayed, cancelled), coach classes and fares.

### UC-C3: Select seats (temporary hold)
- **Actor:** Customer
- **Precondition:** Logged in, trip is bookable.
- **Main flow:**
  1. Customer chooses a class and opens the seat map for the chosen from → to segment.
  2. Seat map shows available, held and booked seats.
  3. Customer selects seats (up to the max seats per booking).
  4. System atomically holds the seats for the hold duration (for example 10 minutes) and creates a `PENDING` booking.
  5. A countdown timer is shown.
- **Alternate flows:**
  - A seat was taken a moment earlier: the system rejects it, rolls back any other holds from the same request, and asks the customer to choose again.
  - Timer runs out: holds are released and the booking becomes `EXPIRED`.
- **Postcondition:** Seats are held for this customer only.

### UC-C4: Enter passenger details
- **Actor:** Customer
- **Main flow:** For each held seat, customer enters passenger name and phone, then reviews the fare summary in BDT.
- **Note:** NID is not collected in this project.

### UC-C5: Pay for booking
- **Actor:** Customer, Payment Provider, System
- **Main flow:**
  1. Customer clicks "Pay now".
  2. System creates a checkout with the configured payment provider and redirects the customer.
  3. Customer completes payment.
  4. Provider sends a webhook (or verified callback) to the server.
  5. System verifies it, marks the payment `PAID`, changes seats to `BOOKED`, sets the booking to `CONFIRMED`, and generates QR tickets.
  6. System sends a confirmation email.
- **Alternate flows:**
  - Payment fails or is cancelled: holds are kept until expiry, then released. The customer may retry within the hold time.
  - Checkout session expires: holds are released and the booking becomes `EXPIRED`.
  - Customer returns to the site before the webhook arrives: the page shows "confirming payment" and polls the booking status. A booking is **never** confirmed from the frontend redirect alone.
- **Postcondition:** Booking is `CONFIRMED` and the ticket is available.

### UC-C6: View and download e-ticket
- **Actor:** Customer
- **Main flow:** Customer opens a confirmed booking and sees the PNR, train, route, date, seats, passenger names and QR code. The customer can download it as PDF.

### UC-C7: View my bookings
- **Actor:** Customer
- **Main flow:** Customer sees bookings in tabs (upcoming, completed, cancelled) with status and payment info.

### UC-C8: Cancel booking and get refund
- **Actor:** Customer, Payment Provider
- **Precondition:** Booking is `CONFIRMED`, trip has not departed, and the trip is not flagged non-refundable.
- **Main flow:**
  1. Customer clicks cancel.
  2. System calculates the refund from the admin-defined refund tiers and shows the amount and any non-refundable service charge.
  3. Customer confirms.
  4. System releases the seats, sets the booking to `CANCELLED`, requests the refund through the provider, and then marks it `REFUNDED`.
  5. System emails the customer.
- **Alternate flows:**
  - Too close to departure (0% tier): cancellation may still be allowed with no refund, or blocked, depending on the rule.
  - Refund call fails: booking stays `CANCELLED` with refund status `PENDING` for admin follow-up.

### UC-C9: Receive trip notifications
- **Actor:** Customer, System
- **Main flow:** When an operator or admin marks a booked trip as delayed or cancelled, the system emails affected customers and shows an alert on the dashboard.

---

## 6. Operator Use Cases

> Operators are created by an admin and assigned to a station. They can only access data for their own station.

### UC-O1: View my trips
- **Actor:** Operator
- **Main flow:** Operator opens the dashboard and sees today's and upcoming trips at their station with status badges, seats booked and expected passengers.

### UC-O2: Update trip status
- **Actor:** Operator
- **Precondition:** Trip belongs to the operator's station.
- **Main flow:**
  1. Operator opens a trip and picks a new status (on time, delayed, departed, arrived, cancelled).
  2. For a delay, the operator enters the delay in minutes.
  3. System saves the change and triggers customer notifications (UC-C9).
- **Alternate flows:**
  - Trip belongs to another station: `403 Not your station`.
  - A cancelled trip: the system asks the admin to confirm, because cancellation triggers mass refunds (see UC-A11).

### UC-O3: View passenger manifest
- **Actor:** Operator
- **Main flow:** Operator opens a trip's manifest, filters by coach or class, sees passenger name, phone and seat, and can export it as CSV or PDF.

### UC-O4: Scan and validate ticket
- **Actor:** Operator
- **Main flow:**
  1. Operator opens the scanner page on a phone and scans the passenger's QR code.
  2. System verifies the QR signature and checks it against the trip, booking status and seat.
  3. System shows the passenger name, seat and class, and marks the ticket `used`.
- **Alternate flows:** The scanner shows a clear message for each failure:
  - Invalid or forged QR
  - Ticket already used
  - Booking cancelled or refunded
  - Wrong train or wrong date
- **Postcondition:** Valid ticket is marked as used and cannot be scanned again.

### UC-O5: Counter sale
- **Actor:** Operator
- **Precondition:** Offline quota is available for the trip.
- **Main flow:**
  1. Operator picks a trip, class and seats from the counter quota.
  2. Operator enters passenger name and phone, collects cash, and confirms.
  3. System creates a `CONFIRMED` booking with channel `COUNTER`, records a `cash` payment, and prints or shows the ticket.
- **Alternate flow:** Quota is exhausted, so the sale is refused.

### UC-O6: View station report
- **Actor:** Operator
- **Main flow:** Operator sees daily check-in counts, no-shows and occupancy for their trips.

---

## 7. Admin Use Cases

### UC-A1: Manage users
- **Actor:** Admin
- **Main flow:** Admin searches and filters users, views details, suspends or reactivates accounts, and changes roles.
- **Alternate flow:** An admin cannot suspend or demote their own account.

### UC-A2: Create operator
- **Actor:** Admin
- **Main flow:** Admin enters operator details, selects a station and creates the account (or promotes an existing user). The operator then logs in and lands on `/dashboard/operator`.

### UC-A3: Manage stations
- **Actor:** Admin
- **Main flow:** Admin creates, edits or deactivates stations (name in English and Bangla, code, city).
- **Alternate flow:** A station used by an active route cannot be deleted.

### UC-A4: Manage trains and coaches
- **Actor:** Admin
- **Main flow:** Admin creates a train and defines its coaches, class (Shovan, Snigdha, AC, etc.), seat count and seat layout.

### UC-A5: Manage routes
- **Actor:** Admin
- **Main flow:** Admin builds a route as an ordered list of stops, with arrival and departure time offsets and distance for each stop.

### UC-A6: Schedule trips
- **Actor:** Admin
- **Main flow:** Admin picks a train and route, sets the date (single or recurring) and offline quota, and the system creates the trips and generates seat inventory.

### UC-A7: Set fares
- **Actor:** Admin
- **Main flow:** Admin sets the base fare and per-km fare for each class. The system uses these to price any from → to segment.

### UC-A8: Configure rules
- **Actor:** Admin
- **Main flow:** Admin edits seat-hold time, advance booking window, max seats per booking, service charge and refund tiers. Changes apply to new bookings.

### UC-A9: View bookings and payments
- **Actor:** Admin
- **Main flow:** Admin searches by PNR, phone, email, date or status, and opens a booking to see passengers, payment and history.

### UC-A10: Manual refund
- **Actor:** Admin, Payment Provider
- **Main flow:** Admin opens a booking, enters the refund amount and reason, and the system refunds through the provider and updates the booking and payment status.

### UC-A11: Cancel a trip
- **Actor:** Admin, System
- **Main flow:**
  1. Admin cancels a trip.
  2. System marks the trip `CANCELLED`.
  3. System finds all confirmed bookings for the trip, refunds each in full, and marks them `REFUNDED`.
  4. System notifies all affected customers.
- **Alternate flow:** Failed refunds are listed for manual retry.

### UC-A12: View analytics
- **Actor:** Admin
- **Main flow:** Admin sees revenue by day, week and route, seat occupancy, popular routes, cancellation and refund rates, and user counts by role.

---

## 8. System Use Cases

### UC-S1: Release expired seat holds
- **Trigger:** Cron job every minute.
- **Flow:** System finds `HELD` segments whose `holdExpiresAt` has passed, removes them, and sets the matching `PENDING` bookings to `EXPIRED`.

### UC-S2: Process payment webhook
- **Trigger:** Payment provider calls the webhook.
- **Flow:** System verifies the signature, finds the booking, and confirms or fails it. Repeated webhooks for the same payment are ignored (idempotent).

### UC-S3: Send notifications
- **Trigger:** Booking confirmed, booking cancelled, refund processed, trip delayed or cancelled.
- **Flow:** System sends an email to the customer.

---

## 9. Key Flow: Booking a Ticket

```mermaid
sequenceDiagram
  actor C as Customer
  participant FE as Next.js
  participant API as Express API
  participant DB as MongoDB
  participant PP as Payment Provider

  C->>FE: Search trains, choose trip
  FE->>API: GET /trips/:id/seats
  API->>DB: Read seat availability
  API-->>FE: Seat map
  C->>FE: Select seats
  FE->>API: POST /bookings
  API->>DB: Atomic hold + create PENDING booking
  API-->>FE: Booking + hold timer
  C->>FE: Enter passenger details, click Pay
  FE->>API: POST /bookings/:id/pay
  API->>PP: Create checkout
  PP-->>C: Payment page
  C->>PP: Pay
  PP->>API: Webhook (payment success)
  API->>DB: Seats BOOKED, booking CONFIRMED, create QR
  API-->>C: Confirmation email
  FE->>API: Poll booking status
  API-->>FE: CONFIRMED + ticket
```

---

## 10. Status Lifecycles

**Booking**
```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED: payment success
  PENDING --> EXPIRED: hold timeout / payment failed
  CONFIRMED --> CANCELLED: customer or admin cancels
  CANCELLED --> REFUNDED: refund processed
  CONFIRMED --> REFUNDED: trip cancelled / manual refund
```

**Trip**
```mermaid
stateDiagram-v2
  [*] --> SCHEDULED
  SCHEDULED --> ON_TIME
  SCHEDULED --> DELAYED
  ON_TIME --> DELAYED
  ON_TIME --> DEPARTED
  DELAYED --> DEPARTED
  DEPARTED --> ARRIVED
  SCHEDULED --> CANCELLED
  ON_TIME --> CANCELLED
  DELAYED --> CANCELLED
```

**Seat segment:** `AVAILABLE` → `HELD` → `BOOKED`, and `HELD` or `BOOKED` → `AVAILABLE` on expiry or cancellation.

---

## 11. Business Rules

| ID | Rule |
|---|---|
| BR-01 | Public registration creates only `customer` accounts. Operators and admins are created by an admin or seeded. |
| BR-02 | Registration requires a unique username, a unique email, a valid Bangladeshi phone number, and matching passwords of at least 8 characters. NID is not collected. |
| BR-03 | A customer cannot book a seat that overlaps an existing held or booked segment on the same trip. |
| BR-04 | Seat holds last for the admin-configured time (default 10 minutes) and then are released automatically. |
| BR-05 | A booking is confirmed only after server-side payment verification, never from a frontend redirect. |
| BR-06 | The refund amount follows admin-defined tiers based on time before departure. The service charge is non-refundable. |
| BR-07 | Cancelling a trip refunds every confirmed booking in full. |
| BR-08 | An operator can access only trips that belong to their assigned station. |
| BR-09 | A QR ticket can be validated only once, and cancelled or refunded tickets are rejected. |
| BR-10 | Maximum seats per booking and the advance booking window are admin settings. |
| BR-11 | All amounts are stored and shown in BDT. |
| BR-12 | Every protected API route checks role and, where relevant, ownership on the server. |

> Rules such as the booking window, ticket limits and refund percentages are placeholders you can adjust. Real Bangladesh Railway policies change, especially around Eid, so check the official source before copying any figure.

---

## 12. Non-Functional Requirements

| Area | Requirement |
|---|---|
| **Security** | bcrypt password hashing, JWT in httpOnly cookie, Zod validation on all input, rate limiting on login and booking routes, signed QR tokens, role and ownership checks on every API route |
| **Consistency** | Seat holds use atomic MongoDB updates so double booking is impossible |
| **Reliability** | Idempotent payment webhooks, scheduled cleanup of expired holds, retry list for failed refunds |
| **Performance** | Indexes on `trips (date, route)`, `seatInventory (tripId, seatNo)`, `bookings (userId, pnr)` |
| **Usability** | Mobile-first layout, clear error messages, optional Bangla / English toggle |
| **Maintainability** | Pluggable payment provider interface, shared validation schemas, configurable business rules |
| **Privacy** | No card data stored, images hosted externally, minimal personal data |

---

## 13. Out of Scope (for this version)

- NID verification
- Real integration with Bangladesh Railway systems
- Native mobile apps
- Multi-leg journeys across different trains in one booking
- Real-time seat sync across users (can be added later with WebSocket)
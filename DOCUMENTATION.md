# 💊 Eyerus Pharmacy Management System — Documentation

> **Version:** 1.0.0 | **Built by:** Asmerom (3rd Year Software Engineering Student)
> **Last updated:** November 2026

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [System Architecture](#3-system-architecture)
4. [Database Schema](#4-database-schema)
5. [Backend API Reference](#5-backend-api-reference)
   - [Authentication Endpoints](#51-authentication-endpoints)
   - [Drug Inventory Endpoints](#52-drug-inventory-endpoints)
   - [Sales Endpoints](#53-sales-endpoints)
6. [Frontend Components](#6-frontend-components)
7. [Authentication & Security](#7-authentication--security)
8. [Multi-Tenant System](#8-multi-tenant-system)
9. [Setup & Installation](#9-setup--installation)
10. [Project File Structure](#10-project-file-structure)

---

## 1. Project Overview

The **Eyerus Pharmacy Management System** is a full-stack, multi-tenant web application designed for pharmacy owners to manage their drug inventory, record sales, and track daily business performance. Each pharmacy owner has their own isolated data — no owner can see or modify another owner's inventory or sales records.

### Key Features

| Feature | Description |
|---|---|
| **Secure Login & Registration** | JWT-based auth with bcrypt password hashing; each pharmacy gets its own account |
| **Drug Inventory Management** | Add, edit, delete, and search medications with stock status indicators |
| **Point-of-Sale (Sell Drug)** | Record single or batch (cart) sales; stock is automatically decremented with transaction safety |
| **Dashboard** | Live stats: total drugs, low stock alerts, out-of-stock count, today's revenue & sales, 7-day trend chart, top-selling drugs |
| **Daily Sales Report** | Full sales history with today / yesterday / weekly / monthly revenue summaries |
| **Digital Receipts** | Optional WhatsApp / Telegram / print receipt after each sale |
| **Settings** | Change password from within the app |
| **Mobile Responsive** | Dedicated mobile bottom navigation bar; fully responsive layout on all screen sizes |

---

## 2. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React + Vite | React 18 |
| Styling | Custom CSS | — |
| Charts | Recharts | Latest |
| Icons | Lucide React | Latest |
| Routing | React Router DOM | v6 |
| Backend | Node.js + Express | Node ≥ 18 |
| Authentication | JSON Web Tokens (JWT) | 30-day expiry |
| Password Hashing | bcryptjs | Salt rounds: 10 |
| Database | PostgreSQL | 14+ |
| Environment | dotenv | — |
| Deployment (Frontend) | Vercel | — |

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      CLIENT BROWSER                     │
│          React + Vite SPA  (port 3000 / Vercel)         │
│                                                         │
│  Login/Register → Dashboard → Drugs → Sales → Settings  │
└──────────────────────────┬──────────────────────────────┘
                           │  HTTPS / REST API (JSON)
                           │  Bearer JWT token on every request
┌──────────────────────────▼──────────────────────────────┐
│                   EXPRESS.JS BACKEND                    │
│                    (port 5000)                          │
│                                                         │
│   /api/auth   →  authRoutes.js                          │
│   /api/drugs  →  drugRoutes.js  (auth middleware)       │
│   /api/sales  →  saleRoutes.js  (auth middleware)       │
│   /health     →  health check                           │
└──────────────────────────┬──────────────────────────────┘
                           │  pg (node-postgres)
┌──────────────────────────▼──────────────────────────────┐
│                     POSTGRESQL DATABASE                  │
│                                                         │
│   users ──< drugs        (owner_id FK)                  │
│   users ──< sales        (owner_id FK)                  │
│   drugs ──< sales        (drug_id  FK)                  │
└─────────────────────────────────────────────────────────┘
```

---

## 4. Database Schema

### Table: `users`

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | SERIAL | PRIMARY KEY | Auto-incrementing user ID |
| `username` | VARCHAR(100) | UNIQUE, NOT NULL | Login username (lowercase) |
| `password_hash` | VARCHAR(255) | NOT NULL | bcrypt-hashed password |
| `pharmacy_name` | VARCHAR(200) | — | The owner's pharmacy name |
| `pharmacist_name` | VARCHAR(200) | — | The chief pharmacist's name |
| `role` | VARCHAR(50) | DEFAULT 'owner' | User role |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Registration timestamp |

### Table: `drugs`

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | SERIAL | PRIMARY KEY | Auto-incrementing drug ID |
| `name` | VARCHAR(255) | NOT NULL | Drug name |
| `category` | VARCHAR(100) | NOT NULL | Drug category (e.g., Antibiotic) |
| `price` | DECIMAL(10,2) | NOT NULL | Unit selling price |
| `stock` | INTEGER | DEFAULT 0 | Current stock quantity |
| `expiry_date` | DATE | DEFAULT +1 year | Expiry date |
| `owner_id` | INTEGER | FK → users.id | Tenant isolation key |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Record creation timestamp |

**Stock Status Rules:**
- `stock = 0` → **Out of Stock** (red)
- `0 < stock ≤ 20` → **Low Stock** (amber)
- `stock > 20` → **In Stock** (green)

### Table: `sales`

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | SERIAL | PRIMARY KEY | Auto-incrementing sale ID |
| `drug_id` | INTEGER | FK → drugs.id (CASCADE) | The drug sold |
| `quantity` | INTEGER | NOT NULL | Number of units sold |
| `unit_price` | DECIMAL(10,2) | NOT NULL | Price per unit at time of sale |
| `total_price` | DECIMAL(10,2) | NOT NULL | `unit_price × quantity` |
| `owner_id` | INTEGER | FK → users.id | Tenant isolation key |
| `sale_date` | TIMESTAMP | DEFAULT NOW() | Sale timestamp |

---

## 5. Backend API Reference

**Base URL:** `http://localhost:5000`  
**All `/api/drugs` and `/api/sales` routes require a valid JWT Bearer token.**

### 5.1 Authentication Endpoints

#### `POST /api/auth/login`

Authenticate a pharmacy owner and receive a JWT token.

**Request Body:**
```json
{
  "username": "admin",
  "password": "eyerus1234"
}
```

**Success Response `200`:**
```json
{
  "message": "Login successful",
  "token": "<jwt_token>",
  "user": {
    "id": 1,
    "username": "admin",
    "role": "owner",
    "pharmacy_name": "Eyerus Pharmacy",
    "pharmacist_name": "Eyerus Gebremariam"
  }
}
```

**Error Responses:**
- `400` — Missing username or password
- `401` — Invalid credentials

---

#### `POST /api/auth/register`

Create a new pharmacy owner account.

**Request Body:**
```json
{
  "username": "mypharmacy",
  "password": "mypassword",
  "pharmacyName": "My Pharmacy",
  "pharmacistName": "Dr. Jane Doe"
}
```

**Success Response `201`:**
```json
{
  "message": "Pharmacy account created successfully!",
  "token": "<jwt_token>",
  "user": {
    "id": 2,
    "username": "mypharmacy",
    "role": "owner",
    "pharmacy_name": "My Pharmacy",
    "pharmacist_name": "Dr. Jane Doe"
  }
}
```

**Error Responses:**
- `400` — Missing required fields or password too short (< 6 chars)
- `409` — Username already taken

---

#### `GET /api/auth/verify`

Verify the current session token is still valid. Returns the authenticated user's profile.

**Headers:** `Authorization: Bearer <token>`

**Success Response `200`:**
```json
{
  "user": {
    "id": 1,
    "username": "admin",
    "role": "owner",
    "pharmacy_name": "Eyerus Pharmacy",
    "pharmacist_name": "Eyerus Gebremariam",
    "created_at": "2026-11-01T10:00:00.000Z"
  }
}
```

---

#### `POST /api/auth/change-password`

Change the authenticated user's password.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "currentPassword": "eyerus1234",
  "newPassword": "newsecurepassword"
}
```

**Success Response `200`:**
```json
{ "message": "Password updated successfully!" }
```

**Error Responses:**
- `400` — New password too short or current password wrong
- `401` — Unauthenticated

---

### 5.2 Drug Inventory Endpoints

> **All routes require `Authorization: Bearer <token>` header.**  
> All queries are scoped to the authenticated owner's `owner_id`.

#### `GET /api/drugs`

Fetch all drugs belonging to the authenticated pharmacy owner, ordered by name.

**Success Response `200`:**
```json
[
  {
    "id": 1,
    "name": "Amoxicillin 500mg",
    "category": "Antibiotic",
    "price": "12.50",
    "stock": 150,
    "expiry_date": "2027-11-20",
    "created_at": "2026-11-01T10:00:00.000Z"
  }
]
```

---

#### `POST /api/drugs`

Add a new drug to the inventory.

**Request Body:**
```json
{
  "name": "Vitamin D 1000IU",
  "category": "Vitamin",
  "price": 7.00,
  "stock": 100,
  "expiry_date": "2028-06-30"
}
```
> `expiry_date` is optional — defaults to one year from today.

**Success Response `201`:** Returns the created drug object.

**Error Responses:**
- `400` — Missing required fields (name, category, price, stock)

---

#### `PUT /api/drugs/:id`

Update an existing drug's details.

**URL Params:** `id` — the drug ID

**Request Body:** Same shape as POST (all fields).

**Success Response `200`:** Returns the updated drug object.

**Error Responses:**
- `404` — Drug not found (or not owned by this user)

---

#### `DELETE /api/drugs/:id`

Permanently delete a drug from the inventory.

**URL Params:** `id` — the drug ID

**Success Response `200`:**
```json
{ "message": "Drug deleted successfully" }
```

**Error Responses:**
- `404` — Drug not found

---

#### `GET /api/drugs/stats/dashboard`

Fetch aggregated statistics for the owner's dashboard.

**Success Response `200`:**
```json
{
  "totalDrugs": 20,
  "totalUnits": 2345,
  "lowStock": 3,
  "outOfStock": 2,
  "todaySales": 15,
  "todayRevenue": 342.50,
  "salesTrend": [
    { "day_name": "Fri", "formatted_date": "Nov 14", "revenue": "120.00", "transactions": 5 }
  ],
  "topSelling": [
    { "name": "Paracetamol 500mg", "total_sold": 42 }
  ]
}
```

---

### 5.3 Sales Endpoints

> **All routes require `Authorization: Bearer <token>` header.**

#### `POST /api/sales`

Record one or more drug sales. Supports two modes:

**Mode 1 — Single Sale:**
```json
{
  "drug_id": 1,
  "quantity": 3
}
```

**Mode 2 — Batch / Cart Checkout:**
```json
{
  "items": [
    { "drug_id": 1, "quantity": 2 },
    { "drug_id": 5, "quantity": 1 }
  ]
}
```

Both modes:
- Use database transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) to guarantee atomicity
- Use `SELECT ... FOR UPDATE` to prevent race conditions
- Automatically deduct sold quantity from `drugs.stock`

**Success Response `201` (single):**
```json
{
  "message": "Sale recorded! Sold 3x Amoxicillin 500mg",
  "sale": { "id": 101, "drug_id": 1, "quantity": 3, "unit_price": "12.50", "total_price": "37.50", ... },
  "remainingStock": 147
}
```

**Success Response `201` (batch):**
```json
{
  "message": "Checkout successful!",
  "sales": [ { ... }, { ... } ]
}
```

**Error Responses:**
- `400` — Insufficient stock
- `404` — Drug not found

---

#### `GET /api/sales/daily`

Fetch the full sales history with summary statistics.

**Success Response `200`:**
```json
{
  "sales": [ { "id": 1, "drug_name": "Paracetamol 500mg", "quantity": 5, "unit_price": "3.00", "total_price": "15.00", "date_str": "Nov 20, 2026", "time_str": "10:30 AM", "is_today": true } ],
  "recentSales": [ ... ],
  "trend": [ { "day_name": "Thu", "formatted_date": "Nov 19", "revenue": "95.00", "transactions": 8 } ],
  "summary": {
    "todayRevenue": 342.50,
    "todayTransactions": 15,
    "todayItems": 42,
    "weekRevenue": 1820.00,
    "weekTransactions": 87,
    "monthRevenue": 7640.00,
    "monthTransactions": 320,
    "avgSale": 20.92,
    "topDrug": "Paracetamol 500mg"
  }
}
```

---

#### `GET /api/sales/top`

Fetch the top 10 best-selling drugs by total quantity sold (all time).

**Success Response `200`:**
```json
[
  { "name": "Paracetamol 500mg", "total_sold": "150" },
  { "name": "Aspirin 75mg", "total_sold": "98" }
]
```

---

## 6. Frontend Components

| Component | File | Purpose |
|---|---|---|
| **Login** | `Login.jsx` | Luxury gold-themed login portal; supports username/password auth |
| **Register** | `Register.jsx` | New pharmacy owner registration form |
| **Dashboard** | `Dashboard.jsx` | Live stats cards + 7-day revenue trend chart + top drugs chart |
| **All Drugs** | `AllDrugs.jsx` | Full drug inventory table with stock badges, search, and add/edit/delete |
| **Add Drug Modal** | `AddDrugModal.jsx` | Modal form for adding a new drug |
| **Sell Drug** | `SellDrug.jsx` | POS interface: select drug, set quantity, record sale, generate digital receipt |
| **Daily Sales** | `DailySales.jsx` | Sales history list + today/week/month revenue summaries + trend chart |
| **Sidebar** | `Sidebar.jsx` | Desktop navigation sidebar with pharmacy branding |
| **Header** | `Header.jsx` | Top bar with page title and user info |
| **Mobile Bottom Nav** | `MobileBottomNav.jsx` | Mobile-optimised tab bar for small screens |
| **Settings** | `Settings.jsx` | Change-password form |
| **Protected Route** | `ProtectedRoute.jsx` | HOC that redirects unauthenticated users to `/login` |
| **Create Account Modal** | `CreateAccountModal.jsx` | In-dashboard modal to create additional pharmacy accounts |

### App Routing (React Router v6)

| Path | Component | Auth Required |
|---|---|---|
| `/login` | Login | No |
| `/register` | Register | No |
| `/` | Dashboard | ✅ Yes |
| `/drugs` | AllDrugs | ✅ Yes |
| `/sell` | SellDrug | ✅ Yes |
| `/sales` | DailySales | ✅ Yes |
| `/settings` | Settings | ✅ Yes |

---

## 7. Authentication & Security

- **JWT tokens** are signed with a secret key and expire after **30 days**.
- Tokens are stored in `localStorage` on the client and sent as `Authorization: Bearer <token>` on every protected API call.
- **Passwords** are hashed using `bcryptjs` with **10 salt rounds** before being stored in the database — plain-text passwords are never persisted.
- All `/api/drugs` and `/api/sales` routes pass through `middleware/auth.js`, which decodes the JWT and attaches the user object (`req.user`) to the request.
- If the token is missing, malformed, or expired the API returns `401 Unauthorized`.

---

## 8. Multi-Tenant System

Every pharmacy that registers gets a **fully isolated data environment**:

- Each `users` row represents one pharmacy owner.
- Every `drugs` row and `sales` row carries an `owner_id` column that references `users.id`.
- All database queries include `WHERE owner_id = $1` (using `req.user.id` from the JWT), ensuring one owner can never read or modify another's data.
- On first startup, the backend auto-migrates older schema versions to add `owner_id` to existing tables and assigns any legacy records to the default admin account.

---

## 9. Setup & Installation

### Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 14
- npm

### Step 1 — Database

```bash
# Start PostgreSQL and open psql
psql -U postgres

# Create the database
CREATE DATABASE pharmacy_db;
\q

# Apply the schema and seed data
psql -U postgres -d pharmacy_db -f database.sql
```

### Step 2 — Backend

```bash
cd backend
npm install

# Copy and edit environment variables
copy .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=pharmacy_db
DB_PASSWORD=your_password_here
DB_PORT=5432
JWT_SECRET=your_jwt_secret_here
```

```bash
# Start the backend
npm start
# API available at http://localhost:5000
```

### Step 3 — Frontend

```bash
cd frontend
npm install
npm run dev
# App available at http://localhost:3000
```

### Default Admin Credentials

| Field | Value |
|---|---|
| Username | `admin` |
| Password | `eyerus1234` |
| Pharmacy | Eyerus Pharmacy |
| Pharmacist | Eyerus Gebremariam |

> ⚠️ **Change the default password immediately after first login** in Settings.

---

## 10. Project File Structure

```
pharmacy-management-system/
├── backend/
│   ├── server.js              # Express app, CORS, route registration, auto-migration
│   ├── db.js                  # PostgreSQL connection pool (pg)
│   ├── package.json
│   ├── .env                   # Environment variables (not committed)
│   ├── .env.example           # Template for .env
│   ├── middleware/
│   │   └── auth.js            # JWT verification middleware
│   └── routes/
│       ├── authRoutes.js      # Login, register, verify, change-password
│       ├── drugRoutes.js      # CRUD for drugs + dashboard stats
│       └── saleRoutes.js      # Record sales, daily report, top drugs
├── frontend/
│   ├── index.html
│   ├── vite.config.js         # Vite + API proxy config
│   ├── vercel.json            # Vercel deployment config
│   ├── package.json
│   ├── public/
│   │   ├── login-bg.jpg       # Login background image
│   │   ├── login-logo-badge.png
│   │   └── pills-accent.png
│   └── src/
│       ├── main.jsx           # React entry point
│       ├── App.jsx            # Router + protected routes
│       ├── App.css            # Global styles
│       ├── api.js             # Axios instance with JWT interceptor
│       ├── context/           # React context (AuthContext)
│       └── components/
│           ├── Login.jsx
│           ├── Register.jsx
│           ├── Dashboard.jsx
│           ├── AllDrugs.jsx
│           ├── AddDrugModal.jsx
│           ├── SellDrug.jsx
│           ├── DailySales.jsx
│           ├── Sidebar.jsx
│           ├── Header.jsx
│           ├── MobileBottomNav.jsx
│           ├── Settings.jsx
│           ├── ProtectedRoute.jsx
│           └── CreateAccountModal.jsx
├── database.sql               # PostgreSQL schema + sample data
├── README.md                  # Quick-start guide
├── DOCUMENTATION.md           # This file — full technical documentation
└── .gitignore
```

---

*Eyerus Pharmacy Management System — built with ❤️ by Asmerom*

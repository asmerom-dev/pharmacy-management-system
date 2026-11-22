# 💊 Eyerus Pharmacy Management System

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-purple.svg)](https://vitejs.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791.svg)](https://www.postgresql.org)
[![JWT](https://img.shields.io/badge/Auth-JWT-black.svg)](https://jwt.io)
[![License](https://img.shields.io/badge/License-MIT-brightgreen.svg)](#)

A full-stack, **multi-tenant** web application designed for pharmacy owners and pharmacists to seamlessly manage prescription drugs, track inventory stock levels, record sales transactions with digital receipts, and visualize daily business performance analytics.

> 📄 **Included Documentation:** Check [DOCUMENTATION.md](DOCUMENTATION.md) or download the generated [Pharmacy-Management-System-Overview.pdf](Pharmacy-Management-System-Overview.pdf) (or [Eyerus-Pharmacy-Documentation.pdf](Eyerus-Pharmacy-Documentation.pdf)) for the concise 3-page visual architecture and user guide.

---

## 🌟 Key Features

### 🔐 1. Multi-Tenant Architecture & Authentication
- **Secure Access:** JWT (JSON Web Tokens) with 30-day persistence and `bcryptjs` password encryption.
- **Tenant Isolation:** Every pharmacy owner has an isolated workspace. No owner can see, edit, or delete another pharmacy's medications, sales data, or customer receipts.
- **Role-Based Profiles:** Customizable pharmacy name and pharmacist profile details.

### 📊 2. Interactive Analytics Dashboard
- **Key Metrics Cards:** Total active medicines, low-stock warnings, out-of-stock alerts, today's sales count, and today's gross revenue.
- **7-Day Revenue Trend Chart:** Interactive area/bar visualization powered by Recharts.
- **Top-Selling Medications:** Ranked list of high-velocity pharmaceuticals to streamline re-ordering.

### 💊 3. Medication Inventory Management
- **Full Drug Catalog:** Search by drug name or filter by category (Antibiotics, Gastric, Pain Relief, Diabetes, etc.).
- **Live Stock Badges:** Dynamic color-coded inventory tags (`In Stock`, `Low Stock (< 20)`, `Out of Stock (0)`).
- **Expiry Tracking:** Automatic expiry date alerts for timely stock replenishment.
- **Batch Add / Edit / Delete:** Fast modal-based modals for adding new stock batches or adjusting prices.

### 🛒 4. Point-of-Sale (POS) & Cart Selling
- **Single & Multi-Item Cart Sales:** Add multiple items to a cart, adjust quantities, review order total, and process transactions in a single atomic database operation.
- **Instant Stock Deduction:** Drug inventory is automatically decreased upon checkout with transactional safety.
- **Digital Receipts:** Generate printable receipts, or share instantly with customers via WhatsApp or Telegram.

### 📅 5. Daily Sales & Financial Reporting
- **Granular Sales History:** Timestamped ledger detailing medication name, unit price, quantity sold, total amount, and time.
- **Time Window Filters:** Switch views between Today, Yesterday, Weekly, and Monthly business revenue.

### ⚙️ 6. Settings & Mobile Optimization
- **Profile Customization:** Modify pharmacy name, manager details, and update login credentials safely.
- **Mobile-Responsive UI:** Dedicated bottom navigation bar and mobile layout for smartphone and tablet operation.

---

## 🛠️ Tech Stack

| Layer | Technology | Details |
|---|---|---|
| **Frontend** | React 18 + Vite | Single Page Application (SPA), Context API |
| **Styling** | Custom Responsive CSS | CSS variables, desktop sidebar & mobile bottom bar |
| **Data Viz** | Recharts | Revenue trends and top drug charts |
| **Icons** | Lucide React | Modern medical & UI iconography |
| **Routing** | React Router DOM v6 | Protected routes, authentication guard |
| **Backend** | Node.js + Express | RESTful API with modular routing & error handling |
| **Security** | JWT + bcryptjs | Bearer token authorization middleware |
| **Database** | PostgreSQL | Relational schema with foreign keys and cascading |

---

## 📐 System Architecture

```
┌────────────────────────────────────────────────────────┐
│                     Client Browser                     │
│               React 18 + Vite (Port 3000)              │
│                                                        │
│  [AuthContext] ──> [Protected Routes] ──> [App Views]  │
└──────────────────────────┬─────────────────────────────┘
                           │  HTTPS / REST API (JSON)
                           │  Bearer Authorization Token
┌──────────────────────────▼─────────────────────────────┐
│                   Express.js Backend                   │
│                       (Port 5000)                      │
│                                                        │
│  ├── /api/auth   →  authRoutes.js                      │
│  ├── /api/drugs  →  drugRoutes.js  (authMiddleware)    │
│  └── /api/sales  →  saleRoutes.js  (authMiddleware)    │
└──────────────────────────┬─────────────────────────────┘
                           │  pg Pool (SQL Queries)
┌──────────────────────────▼─────────────────────────────┐
│                  PostgreSQL Database                   │
│                                                        │
│  ├── users (id, username, password_hash, pharmacy)    │
│  ├── drugs (id, name, category, price, stock, owner_id)│
│  └── sales (id, drug_id, quantity, total_price, ...)   │
└────────────────────────────────────────────────────────┘
```

---

## 🗄️ Database Schema

```sql
-- 1. Users Table (Tenant Owner)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    pharmacy_name VARCHAR(200),
    pharmacist_name VARCHAR(200),
    role VARCHAR(50) DEFAULT 'owner',
    created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Drugs Table (Multi-Tenant Inventory)
CREATE TABLE drugs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    expiry_date DATE DEFAULT (CURRENT_DATE + INTERVAL '1 year'),
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Sales Table
CREATE TABLE sales (
    id SERIAL PRIMARY KEY,
    drug_id INTEGER REFERENCES drugs(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    sale_date TIMESTAMP DEFAULT NOW()
);
```

---

## 🔌 API Endpoints Reference

All endpoints except `/api/auth/login` and `/api/auth/register` require the `Authorization: Bearer <token>` header.

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new pharmacy owner account |
| `POST` | `/api/auth/login` | Authenticate owner and receive JWT token |
| `GET` | `/api/auth/profile` | Fetch authenticated owner profile information |
| `PUT` | `/api/auth/change-password` | Safely change owner password |

### Drug Inventory (`/api/drugs`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/drugs` | Get all medications for authenticated pharmacy |
| `POST` | `/api/drugs` | Add a new drug with category, price, stock, expiry |
| `PUT` | `/api/drugs/:id` | Update medication details or stock level |
| `DELETE` | `/api/drugs/:id` | Remove a drug from inventory |
| `GET` | `/api/drugs/stats/dashboard` | Get dashboard stats (counts, revenue, low stock) |

### Sales & POS (`/api/sales`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/sales` | Record a single sale & decrement inventory |
| `POST` | `/api/sales/batch` | Record a multi-drug cart transaction atomically |
| `GET` | `/api/sales/daily` | Get today's detailed sales history |
| `GET` | `/api/sales/top` | Retrieve top-selling medications for charts |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18 or newer)
- **PostgreSQL** (v14 or newer)
- **npm** or **yarn**

### 2. Database Setup
Ensure PostgreSQL is running locally, then initialize the database:
```bash
# Connect to PostgreSQL
psql -U postgres

# Create the database
CREATE DATABASE pharmacy_db;
\q

# Import schema and seed initial sample data
psql -U postgres -d pharmacy_db -f database.sql
```

> **Default Demo Account:**
> - **Username:** `admin`
> - **Password:** `eyerus1234`
> - **Pharmacy:** Eyerus Pharmacy

### 3. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (or duplicate `.env.example`):
```env
PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=pharmacy_db
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=your_jwt_secret_key_here
```

Start the backend server:
```bash
npm start
# Server runs on http://localhost:5000
```

### 4. Frontend Setup
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
# Application opens at http://localhost:3000
```

---

## 📂 Project Structure

```
pharmacy-management-system/
├── backend/
│   ├── middleware/
│   │   └── auth.js            # JWT bearer token verification
│   ├── routes/
│   │   ├── authRoutes.js      # Register, login, change password
│   │   ├── drugRoutes.js      # Drug CRUD & inventory statistics
│   │   └── saleRoutes.js      # Sales checkout & daily reporting
│   ├── db.js                  # PostgreSQL pool connection
│   ├── server.js              # Express app entry point & CORS
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx        # Stats, charts & top products
│   │   │   ├── AllDrugs.jsx         # Inventory table & search filters
│   │   │   ├── AddDrugModal.jsx     # Modal form to add medications
│   │   │   ├── SellDrug.jsx         # Cart & POS checkout interface
│   │   │   ├── DailySales.jsx       # Daily sales history & receipts
│   │   │   ├── Settings.jsx         # Account settings & password update
│   │   │   ├── Login.jsx            # Secure owner login
│   │   │   ├── Register.jsx         # New pharmacy registration
│   │   │   ├── Sidebar.jsx          # Desktop navigation
│   │   │   ├── MobileBottomNav.jsx  # Mobile navigation bar
│   │   │   └── ProtectedRoute.jsx   # Route auth guard
│   │   ├── context/
│   │   │   ├── AuthContext.jsx      # Global JWT state & user session
│   │   │   └── SettingsContext.jsx  # Theme & UI preference state
│   │   ├── api.js                   # Axios / fetch API client
│   │   ├── App.jsx                  # Route definitions
│   │   ├── App.css                  # Global styles & responsive rules
│   │   └── main.jsx                 # Vite application mount
│   ├── vite.config.js
│   └── package.json
│
├── database.sql                     # Database schema & sample seed data
├── DOCUMENTATION.md                 # Complete 600+ line technical manual
├── generate-pdf.js                  # Pure Node.js documentation PDF generator
├── Eyerus-Pharmacy-Documentation.pdf # Generated PDF ready to share
└── README.md                        # Project documentation
```

---

## 📄 Documentation PDF

A concise, beautifully formatted 3-page PDF overview has been generated for this project:
- **File:** `Pharmacy-Management-System-Overview.pdf` (also available as `Eyerus-Pharmacy-Documentation.pdf`)
- **Contents:** Executive Overview, 3-Tier Architecture Diagram, 4 Core Modules, End-to-End Operational Workflow Diagram, Technical Stack Specs, Security Architecture, and Setup Guide.
- **Regenerate at any time:**
  ```bash
  node generate-pdf.js
  ```

---

## 👨‍💻 Author

Built by **Asmerom**  
*3rd Year Software Engineering Student* 🎓  
GitHub: [@asmerom-dev](https://github.com/asmerom-dev)

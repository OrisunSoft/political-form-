# Swaraj Saarthi Foundation — Political Registration & Admin Portal

Full-stack responsive web application built with **React (Vite)**, **Node.js (Express)**, and **MySQL / MariaDB**.

## Features
- **Bilingual Registration Form (`/`)**: Marathi + English form with 18+ age validation, Indian mobile & PIN validation, client-side photo compression, and consent checkbox.
- **Instant Digital Membership Card (`/card/:membershipId`)**: Generates a branded membership card with portrait photo, member details, and a **scannable QR code** that opens the verified card on the website. Supports PNG download, Print/PDF, and link sharing.
- **Form QR & Link Modal**: Available in both the header and Admin dashboard to copy the form URL or download a high-resolution QR code PNG.
- **Find Card (`/find-card`)**: Look up any existing member card by Membership ID or 10-digit Mobile Number.
- **Admin Dashboard (`/admin`)**:
  - KPI cards (Total, Today, Last 7 Days, Districts/Talukas covered)
  - Interactive charts (Daily Trend, Role Distribution, Top Districts, Gender & Age Groups)
  - Searchable & filterable Registered Users table with instant Card preview & Delete
  - **One-Click Excel Export (`.xlsx`)** for either filtered results or the entire MySQL database.

## Setup & Running Locally

### 1. Configure Environment (`server/.env`)
MariaDB/MySQL is expected on `localhost:3306`. Edit `server/.env` if your MySQL root user has a password or if you want to change admin credentials:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=swaraj_saarthi
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```
*(The server automatically creates the `swaraj_saarthi` database and `registrations` table on startup.)*

### 2. Start Backend & Frontend
Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.
- Public Form: `http://localhost:5173/`
- Admin Login: `http://localhost:5173/admin/login` (default: `admin` / `admin123`)

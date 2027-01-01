# Swaraj Saarthi Foundation — Political Registration & Admin Portal

Full-stack responsive web application built with **React (Vite)**, **Node.js (Express)**, and **MySQL / MariaDB**.

## Features
- **Home Page (`/`)**: Introduces the foundation's online registration, its committee levels and posts, regions and contact number, with a Register button in the header that opens the form.
- **Bilingual Registration Form (`/register`)**: Marathi + English form with 18+ age validation, Indian mobile & PIN validation, client-side photo compression, and consent checkbox.
- **Instant Digital Membership Card (`/card/:membershipId`)**: Generates a branded membership card with portrait photo, member details, and a **scannable QR code** that opens the verified card on the website. One Share button sends the card picture and its link together; the card can also be downloaded as a PDF. The card has a front and a back in the standard ID card size (85.6 x 53.98 mm); the PDF holds one side per page, so print it at 100% ("Actual size"). Printing the card page itself puts both sides on one A4 sheet.
- **Form QR & Link Modal**: Available in both the header and Admin dashboard to copy the form URL or download a high-resolution QR code PNG.
- **Find Card (`/find-card`)**: Look up any existing member card by Membership ID or 10-digit Mobile Number.
- **Admin Dashboard (`/admin`)**:
  - Admins assign each member's post: level (state, region, district, taluka/city, ward, village, booth, state wings), then post, then work area. Members cannot choose it, and it appears on the card and PDF only once assigned
  - The 79 posts, regions and districts are listed in one file, `shared/posts.js`, used by both the server and the website
  - KPI cards (Total, Today, Last 7 Days, Districts/Talukas covered)
  - Reports page with charts and a table view (Daily & Monthly Registrations, Posts Assigned, Level, Post, District, Taluka, Gender, Age & Blood Group)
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
ADMIN_PASSWORD=<choose a private password>
```
*(The server automatically creates the `swaraj_saarthi` database and `registrations` table on startup.)*

### Live site on Hostinger
Connecting the database to the website in hPanel sets `DATABASE_URL`, so no `DB_` values are needed there. Admin login works from the database: on first start the server creates the `admin_settings` table with a session secret and the hash of the first admin password. These environment variables are optional:

| Name | Value |
| --- | --- |
| `ADMIN_USERNAME` | the admin's username (`admin` if not set) |
| `ADMIN_PASSWORD` | a private password, used instead of the first one until it is changed in the admin panel |
| `PUBLIC_APP_URL` | the site's full address, such as `https://example.com` |
| `CLIENT_ORIGIN` | the same address |

Change the password with **Change password** in the admin panel. If it is forgotten, delete the `password_hash` row from `admin_settings` and restart the server; the first password (or `ADMIN_PASSWORD`) works again.

Do not set `PORT`. All names are explained in `server/.env.example`.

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
- Home: `http://localhost:5173/`
- Public Form: `http://localhost:5173/register`
- Admin Login: `http://localhost:5173/admin/login` (uses `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `server/.env`, or the password saved in the database if `ADMIN_PASSWORD` is not set)

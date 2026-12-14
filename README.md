# Noborsho Financial Management System

A MERN monorepo for monthly team contributions and fine management.

## Requirements

- Node.js 20+
- A MongoDB Atlas cluster

## Setup

```powershell
cd C:\project\Calculation
npm install
npm install --prefix client
npm install --prefix server
if (!(Test-Path server\.env)) { Copy-Item server\.env.example server\.env }
notepad server\.env
```

In `server/.env`, fill in:

- `MONGODB_URI`: In Atlas, open your cluster and choose **Connect → Drivers → Node.js**. Copy the connection string, replace `<password>` with the database user's password, and include the `financial_management` database name. URL-encode special characters in the password.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`: set two separate, long, random values.
- `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`: choose your initial Super Admin login; use a unique password with at least 12 characters.

In Atlas, create a database user under **Database Access** and add your current IP under **Network Access**. Do not use the Atlas website account password as the database user's password. Keep `server/.env` private and never commit or share the connection string.

Then run:

```powershell
npm run seed
npm run dev
```

Open `http://localhost:5173`.

The API connects to Atlas using `MONGODB_URI`; Express itself runs locally on port 5000. MongoDB Atlas is the database service, not an Express application host. To make the website available online, deploy the Node/Express server and Vite frontend separately (or together on a compatible host), then set their production environment variables and Atlas network access accordingly.

The seed command is safe to re-run: it adds missing initial records and does not delete existing financial data. Seeded demo Admin and Member accounts use `SEED_ADMIN_PASSWORD`; change these credentials before giving accounts to other people.

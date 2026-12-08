# Agam Mustika — Setup & Local Development Guide

## 1. Database Setup (MySQL)

1. Ensure MySQL 8.0+ is running locally.
2. Import the database schema:
   ```bash
   mysql -u root -p < database/agam_mustika.sql
   ```

## 2. Backend Setup (Node.js + Express + Socket.IO)

1. Navigate to `backend/`:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your MySQL credentials:
   ```bash
   cp .env.example .env
   ```
3. Seed default staff accounts & sample menus:
   ```bash
   npm run seed
   ```
   Default staff accounts (password: `password123`):
   - **Admin**: `admin`
   - **Cashier**: `cashier`
   - **Kitchen**: `kitchen`
   - **Waiter**: `waiter`
4. Start the backend server:
   ```bash
   npm run dev
   ```
   Backend runs on `http://localhost:5000`.

## 3. Frontend Setup (React + Vite)

1. From the project root:
   ```bash
   npm install
   cp .env.example .env
   npm run dev
   ```
2. Open in browser:
   - **Customer Website**: `http://localhost:5173/?table=TBL-01`
   - **Staff Login**: `http://localhost:5173/staff/login`

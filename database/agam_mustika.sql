-- Agam Mustika Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS agam_mustika
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agam_mustika;

-- 1. Users (Staff: admin, cashier, kitchen, waiter)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(150) NOT NULL,
  role ENUM('admin', 'cashier', 'kitchen', 'waiter') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tables
CREATE TABLE IF NOT EXISTS tables (
  id INT AUTO_INCREMENT PRIMARY KEY,
  table_number VARCHAR(20) NOT NULL,
  table_code VARCHAR(50) NOT NULL UNIQUE,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active'
);

-- 3. Categories
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE
);

-- 4. Menus
CREATE TABLE IF NOT EXISTS menus (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  menu_name VARCHAR(150) NOT NULL,
  description TEXT,
  price DECIMAL(12, 2) NOT NULL,
  image VARCHAR(255),
  availability TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_menus_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 5. Orders
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(50) NOT NULL UNIQUE,
  table_id INT NOT NULL,
  total_price DECIMAL(12, 2) NOT NULL,
  payment_status ENUM('PENDING', 'WAITING_CONFIRMATION', 'PAID', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  order_status ENUM('WAITING_PAYMENT', 'WAITING_CONFIRMATION', 'QUEUED', 'PROCESSING', 'READY', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'WAITING_PAYMENT',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_table
    FOREIGN KEY (table_id) REFERENCES tables(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 6. Order Details
CREATE TABLE IF NOT EXISTS order_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_id INT NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  notes TEXT,
  CONSTRAINT fk_order_details_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_order_details_menu
    FOREIGN KEY (menu_id) REFERENCES menus(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 7. Payments
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'QRIS',
  payment_proof VARCHAR(255),
  payment_status ENUM('PENDING', 'WAITING_CONFIRMATION', 'PAID', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  confirmed_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_payments_user
    FOREIGN KEY (confirmed_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
);

-- 8. Complaints
CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  waiter_id INT NOT NULL,
  complaint_message TEXT NOT NULL,
  status ENUM('OPEN', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaints_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_complaints_waiter
    FOREIGN KEY (waiter_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- Seed default tables
INSERT IGNORE INTO tables (table_number, table_code, status) VALUES
  ('01', 'TBL-01', 'active'),
  ('02', 'TBL-02', 'active'),
  ('03', 'TBL-03', 'active'),
  ('04', 'TBL-04', 'active'),
  ('05', 'TBL-05', 'active');

-- Seed default categories
INSERT IGNORE INTO categories (category_name) VALUES
  ('Coffee'),
  ('Non-Coffee'),
  ('Food'),
  ('Snack');

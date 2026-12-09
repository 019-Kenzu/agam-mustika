import crypto from 'crypto';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import mysql from 'mysql2/promise';
import { Server } from 'socket.io';

dotenv.config();

// A failed query in a route must not take the whole API down.
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));

const app = express();
const server = http.createServer(app);
const allowedOrigins = process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : '*';
const io = new Server(server, { cors: { origin: allowedOrigins } });
const emit = (event, payload) => io.emit(event, payload);
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : '*',
  })
);
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQLHOST,
  port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
  user: process.env.DB_USER || process.env.MYSQLUSER,
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD,
  database: process.env.DB_NAME || process.env.MYSQLDATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  // Railway MySQL uses caching_sha2_password; connection stays on the private network.
  allowPublicKeyRetrieval: true,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Create the tables this API uses if they do not exist yet.
async function ensureSchema() {
  await pool.query(`CREATE TABLE IF NOT EXISTS orders (
    order_id VARCHAR(50) PRIMARY KEY,
    table_number VARCHAR(50) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
    service_fee DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(30) NOT NULL DEFAULT 'QRIS',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    status_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(50) NOT NULL,
    product_id VARCHAR(100),
    product_name VARCHAR(150) NOT NULL,
    price DECIMAL(12, 2) NOT NULL,
    quantity INT NOT NULL,
    selected_option VARCHAR(255),
    note TEXT,
    INDEX idx_order_items_order (order_id)
  )`);
  await pool
    .query('ALTER TABLE orders ADD COLUMN confirmed_by_name VARCHAR(150) NULL')
    .catch((err) => {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    });
  await pool.query(`CREATE TABLE IF NOT EXISTS payment_proofs (
    order_id VARCHAR(50) PRIMARY KEY,
    mime_type VARCHAR(100) NOT NULL,
    data MEDIUMBLOB NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(150) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS menus (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    menu_name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(12, 2) NOT NULL,
    availability TINYINT(1) NOT NULL DEFAULT 1,
    image_mime VARCHAR(100),
    image_data MEDIUMBLOB
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS tables (
    id INT AUTO_INCREMENT PRIMARY KEY,
    table_number VARCHAR(20) NOT NULL,
    table_code VARCHAR(50) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(50) NOT NULL,
    waiter_name VARCHAR(150) NOT NULL,
    complaint_message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  const [[{ userCount }]] = await pool.query('SELECT COUNT(*) AS userCount FROM users');
  if (userCount === 0) {
    for (const u of DEFAULT_STAFF) {
      await pool.query('INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)', [
        u.username,
        hashPassword(u.password),
        u.name,
        u.role,
      ]);
    }
  }
}

const ORDER_STATUS_KEYS = [
  'PAYMENT_SUCCESSFUL',
  'ORDER_RECEIVED',
  'PREPARING_ORDER',
  'ORDER_READY',
  'DELIVERING',
  'COMPLETED',
];

function generateOrderId() {
  const now = new Date();
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `AM-${datePart}-${randomPart}`;
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Staff Auth (POST /api/auth/login & GET /api/auth/me)
const DEFAULT_STAFF = [
  { id: 1, username: 'admin', name: 'Admin Agam Mustika', role: 'admin', password: process.env.STAFF_PASSWORD || 'agammustika' },
  { id: 2, username: 'kasir', name: 'Kasir Agam Mustika', role: 'cashier', password: process.env.STAFF_PASSWORD || 'agammustika' },
  { id: 3, username: 'kitchen', name: 'Kitchen Agam Mustika', role: 'kitchen', password: process.env.STAFF_PASSWORD || 'agammustika' },
  { id: 4, username: 'waiter', name: 'Waiter Agam Mustika', role: 'waiter', password: process.env.STAFF_PASSWORD || 'agammustika' },
];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 32).toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const given = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

const TOKEN_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function signToken(user) {
  const payload = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const { exp, ...user } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return exp > Date.now() ? user : null;
  } catch {
    return null;
  }
}

function requireStaff(...roles) {
  return (req, res, next) => {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    const user = verifyToken(token);
    if (!user) return res.status(401).json({ message: 'Unauthorized' });
    if (roles.length && !roles.includes(user.role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    req.user = user;
    next();
  };
}

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [
      String(username).trim().toLowerCase(),
    ]);
    const matched = rows[0];
    if (!matched || !verifyPassword(String(password), matched.password_hash)) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }
    const user = { id: matched.id, username: matched.username, name: matched.name, role: matched.role };
    res.json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', requireStaff(), (req, res) => {
  res.json({ user: req.user });
});

// Orders and payments (staff dashboards)
function orderStatusOf(row) {
  if (row.payment_status === 'REJECTED') return 'CANCELLED';
  if (row.payment_status === 'PENDING') return 'WAITING_PAYMENT';
  if (row.payment_status === 'WAITING_CONFIRMATION') return 'WAITING_CONFIRMATION';
  if (row.status_index <= 1) return 'QUEUED';
  if (row.status_index === 2) return 'PROCESSING';
  if (row.status_index <= 4) return 'READY';
  return 'DELIVERED';
}

async function listOrders({ paymentStatus, orderStatus, orderId } = {}) {
  const paymentStatuses = paymentStatus ? String(paymentStatus).split(',') : null;
  const where = [];
  const params = [];
  if (paymentStatuses) {
    where.push('o.payment_status IN (?)');
    params.push(paymentStatuses);
  }
  if (orderId) {
    where.push('o.order_id = ?');
    params.push(orderId);
  }
  const [orders] = await pool.query(
    `SELECT o.*, (p.order_id IS NOT NULL) AS has_proof
     FROM orders o LEFT JOIN payment_proofs p ON p.order_id = o.order_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY o.created_at DESC LIMIT 300`,
    params
  );
  const orderStatuses = orderStatus ? String(orderStatus).split(',') : null;
  const filtered = orders.filter((o) => !orderStatuses || orderStatuses.includes(orderStatusOf(o)));
  if (filtered.length === 0) return [];
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id IN (?)', [
    filtered.map((o) => o.order_id),
  ]);
  return filtered.map((o) => ({
    id: o.order_id,
    order_code: o.order_id,
    orderCode: o.order_id,
    table_number: o.table_number,
    total_price: o.total,
    payment_status: o.payment_status,
    order_status: orderStatusOf(o),
    status_index: o.status_index,
    payment_proof: o.has_proof ? `/api/payments/${encodeURIComponent(o.order_id)}/proof` : null,
    confirmed_by_name: o.confirmed_by_name,
    created_at: o.created_at,
    items: items
      .filter((i) => i.order_id === o.order_id)
      .map((i) => ({
        id: i.id,
        menu_name: i.product_name,
        price: i.price,
        quantity: i.quantity,
        notes: [i.selected_option, i.note].filter(Boolean).join(' · ') || null,
      })),
  }));
}

async function getOrderPayload(orderId) {
  const [order] = await listOrders({ orderId });
  return order;
}

app.get('/api/orders', requireStaff(), async (req, res) => {
  try {
    res.json(
      await listOrders({ paymentStatus: req.query.payment_status, orderStatus: req.query.order_status })
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/payments', requireStaff('cashier', 'admin'), async (_req, res) => {
  try {
    res.json(await listOrders());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function decidePayment(paymentStatus, statusIndex) {
  return async (req, res) => {
    try {
      const [result] = await pool.query(
        `UPDATE orders SET payment_status = ?, status_index = ?, confirmed_by_name = ?
         WHERE order_id = ? AND payment_status = 'WAITING_CONFIRMATION'`,
        [paymentStatus, statusIndex, req.user.name, req.params.orderId]
      );
      if (result.affectedRows === 0) {
        return res.status(409).json({ message: 'Order is not waiting for confirmation' });
      }
      const payload = await getOrderPayload(req.params.orderId);
      if (paymentStatus === 'PAID') {
        emit('payment:approved', payload);
        emit('order:queued', payload);
      } else {
        emit('payment:rejected', payload);
      }
      emit('order:updated', payload);
      res.json({ orderId: req.params.orderId, paymentStatus });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
}

app.patch('/api/payments/:orderId/approve', requireStaff('cashier', 'admin'), decidePayment('PAID', 1));
app.patch('/api/payments/:orderId/reject', requireStaff('cashier', 'admin'), decidePayment('REJECTED', 0));

// Admin: reports, categories, menus, tables, users, complaints
const admin = requireStaff('admin');
const money = (v) => Number(v || 0);

app.get('/api/reports/summary', admin, async (_req, res) => {
  try {
    const [[today]] = await pool.query(
      `SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total END), 0) AS revenue
       FROM orders WHERE DATE(created_at) = CURDATE()`
    );
    const [[all]] = await pool.query(
      `SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total END), 0) AS revenue,
              COALESCE(SUM(payment_status = 'WAITING_CONFIRMATION'), 0) AS pending
       FROM orders`
    );
    const [[complaints]] = await pool.query(
      "SELECT COUNT(*) AS n FROM complaints WHERE status = 'OPEN'"
    );
    const recap = async (periodExpr, limit) => {
      const [rows] = await pool.query(
        `SELECT ${periodExpr} AS period, COUNT(*) AS n,
                COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total END), 0) AS revenue
         FROM orders GROUP BY period ORDER BY period DESC LIMIT ${limit}`
      );
      return rows.map((r) => ({ period: r.period, totalOrders: money(r.n), totalRevenue: money(r.revenue) }));
    };
    res.json({
      todayOrders: money(today.n),
      todayRevenue: money(today.revenue),
      totalOrders: money(all.n),
      totalRevenue: money(all.revenue),
      pendingPayments: money(all.pending),
      openComplaints: money(complaints.n),
      dailyRecap: await recap("DATE_FORMAT(created_at, '%Y-%m-%d')", 30),
      weeklyRecap: await recap(
        "CONCAT(DATE_FORMAT(created_at, '%Y-%m'), ' - Week ', FLOOR((DAYOFMONTH(created_at) - 1) / 7) + 1)",
        12
      ),
      monthlyRecap: await recap("DATE_FORMAT(created_at, '%Y-%m')", 12),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/categories', admin, async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories ORDER BY category_name');
  res.json(rows);
});

app.post('/api/categories', admin, async (req, res) => {
  const name = String(req.body?.category_name || '').trim();
  if (!name) return res.status(400).json({ message: 'Category name is required' });
  try {
    const [r] = await pool.query('INSERT INTO categories (category_name) VALUES (?)', [name]);
    res.status(201).json({ id: r.insertId, category_name: name });
  } catch (err) {
    res.status(err.code === 'ER_DUP_ENTRY' ? 409 : 500).json({
      message: err.code === 'ER_DUP_ENTRY' ? 'Category already exists' : err.message,
    });
  }
});

app.delete('/api/categories/:id', admin, async (req, res) => {
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM menus WHERE category_id = ?', [req.params.id]);
  if (n > 0) return res.status(409).json({ message: 'Category still has menus' });
  await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

const MENU_SELECT = `SELECT m.id, m.category_id, c.category_name, m.menu_name, m.description, m.price,
  m.availability, (m.image_data IS NOT NULL) AS has_image
  FROM menus m JOIN categories c ON c.id = m.category_id`;

function menuJson(r) {
  const { has_image: hasImage, ...rest } = r;
  return { ...rest, price: money(r.price), image: hasImage ? `/api/menus/${r.id}/image` : null };
}

app.get('/api/menus', admin, async (_req, res) => {
  const [rows] = await pool.query(`${MENU_SELECT} ORDER BY c.category_name, m.menu_name`);
  res.json(rows.map(menuJson));
});

app.get('/api/menus/:id/image', async (req, res) => {
  const [rows] = await pool.query('SELECT image_mime, image_data FROM menus WHERE id = ?', [req.params.id]);
  if (!rows[0]?.image_data) return res.status(404).json({ message: 'No image' });
  res.type(rows[0].image_mime).send(rows[0].image_data);
});

app.post('/api/menus', admin, (req, res) => {
  upload.single('image')(req, res, async (uploadErr) => {
    if (uploadErr) return res.status(400).json({ message: uploadErr.message });
    const { category_id: categoryId, menu_name: name, description, price, availability } = req.body || {};
    if (!categoryId || !String(name || '').trim() || !(Number(price) >= 0) || price === '') {
      return res.status(400).json({ message: 'Category, name and price are required' });
    }
    if (req.file && !/^image\//.test(req.file.mimetype)) {
      return res.status(400).json({ message: 'Image must be an image file' });
    }
    try {
      const [r] = await pool.query(
        `INSERT INTO menus (category_id, menu_name, description, price, availability, image_mime, image_data)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          categoryId,
          String(name).trim(),
          description || '',
          Number(price),
          availability === '0' ? 0 : 1,
          req.file?.mimetype || null,
          req.file?.buffer || null,
        ]
      );
      const [rows] = await pool.query(`${MENU_SELECT} WHERE m.id = ?`, [r.insertId]);
      res.status(201).json(menuJson(rows[0]));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });
});

app.put('/api/menus/:id', admin, async (req, res) => {
  const fields = { menu_name: 'menu_name', description: 'description', price: 'price', category_id: 'category_id' };
  const sets = [];
  const params = [];
  for (const key of Object.keys(fields)) {
    if (req.body?.[key] !== undefined) {
      sets.push(`${fields[key]} = ?`);
      params.push(req.body[key]);
    }
  }
  if (req.body?.availability !== undefined) {
    sets.push('availability = ?');
    params.push(req.body.availability ? 1 : 0);
  }
  if (sets.length === 0) return res.status(400).json({ message: 'Nothing to update' });
  await pool.query(`UPDATE menus SET ${sets.join(', ')} WHERE id = ?`, [...params, req.params.id]);
  const [rows] = await pool.query(`${MENU_SELECT} WHERE m.id = ?`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Menu not found' });
  res.json(menuJson(rows[0]));
});

app.delete('/api/menus/:id', admin, async (req, res) => {
  await pool.query('DELETE FROM menus WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

app.get('/api/tables', admin, async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM tables ORDER BY table_number + 0, table_number');
  res.json(rows);
});

app.post('/api/tables', admin, async (req, res) => {
  const { table_number: number, table_code: code, status } = req.body || {};
  if (!String(number || '').trim() || !String(code || '').trim()) {
    return res.status(400).json({ message: 'Table number and code are required' });
  }
  try {
    const [r] = await pool.query('INSERT INTO tables (table_number, table_code, status) VALUES (?, ?, ?)', [
      String(number).trim(),
      String(code).trim(),
      status === 'inactive' ? 'inactive' : 'active',
    ]);
    const [rows] = await pool.query('SELECT * FROM tables WHERE id = ?', [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(err.code === 'ER_DUP_ENTRY' ? 409 : 500).json({
      message: err.code === 'ER_DUP_ENTRY' ? 'Table code already exists' : err.message,
    });
  }
});

app.put('/api/tables/:id', admin, async (req, res) => {
  const status = req.body?.status === 'inactive' ? 'inactive' : 'active';
  await pool.query('UPDATE tables SET status = ? WHERE id = ?', [status, req.params.id]);
  const [rows] = await pool.query('SELECT * FROM tables WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Table not found' });
  res.json(rows[0]);
});

const ROLES = ['admin', 'cashier', 'kitchen', 'waiter'];

app.get('/api/users', admin, async (_req, res) => {
  const [rows] = await pool.query('SELECT id, username, name, role, created_at FROM users ORDER BY id');
  res.json(rows);
});

app.post('/api/users', admin, async (req, res) => {
  const { username, password, name, role } = req.body || {};
  const cleanName = String(username || '').trim().toLowerCase();
  if (!cleanName || !String(name || '').trim() || !ROLES.includes(role)) {
    return res.status(400).json({ message: 'Username, name and a valid role are required' });
  }
  if (String(password || '').length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  try {
    const [r] = await pool.query('INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)', [
      cleanName,
      hashPassword(String(password)),
      String(name).trim(),
      role,
    ]);
    res.status(201).json({ id: r.insertId, username: cleanName, name: String(name).trim(), role });
  } catch (err) {
    res.status(err.code === 'ER_DUP_ENTRY' ? 409 : 500).json({
      message: err.code === 'ER_DUP_ENTRY' ? 'Username already exists' : err.message,
    });
  }
});

app.delete('/api/users/:id', admin, async (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }
  await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

const COMPLAINT_SELECT = `SELECT c.id, c.order_id, c.order_id AS order_code, o.table_number, c.waiter_name,
  c.complaint_message, c.status, c.created_at
  FROM complaints c LEFT JOIN orders o ON o.order_id = c.order_id`;

app.get('/api/complaints', admin, async (_req, res) => {
  const [rows] = await pool.query(`${COMPLAINT_SELECT} ORDER BY c.created_at DESC`);
  res.json(rows);
});

app.post('/api/complaints', requireStaff('waiter', 'admin'), async (req, res) => {
  const orderId = String(req.body?.order_id || '').trim();
  const message = String(req.body?.complaint_message || '').trim();
  if (!orderId || !message) {
    return res.status(400).json({ message: 'order_id and complaint_message are required' });
  }
  try {
    const [orders] = await pool.query('SELECT order_id FROM orders WHERE order_id = ?', [orderId]);
    if (orders.length === 0) return res.status(404).json({ message: 'Order not found' });
    const [r] = await pool.query(
      'INSERT INTO complaints (order_id, waiter_name, complaint_message) VALUES (?, ?, ?)',
      [orderId, req.user.name, message]
    );
    const [rows] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ?`, [r.insertId]);
    emit('complaint:created', rows[0]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.patch('/api/complaints/:id/resolve', admin, async (req, res) => {
  await pool.query("UPDATE complaints SET status = 'RESOLVED' WHERE id = ?", [req.params.id]);
  const [rows] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ?`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Complaint not found' });
  res.json(rows[0]);
});

// Create new order
app.post('/api/orders', async (req, res) => {
  const { tableNumber, items, subtotal, serviceFee, total } = req.body;
  if (!tableNumber || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Invalid order payload' });
  }

  const orderId = generateOrderId();
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO orders (order_id, table_number, subtotal, service_fee, total, payment_method, payment_status, status_index)
       VALUES (?, ?, ?, ?, ?, 'QRIS', 'PENDING', 0)`,
      [orderId, tableNumber, subtotal, serviceFee, total]
    );

    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, selected_option, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.id,
          item.name,
          item.price,
          item.quantity,
          item.selectedOption || null,
          item.note || null,
        ]
      );
    }

    await conn.commit();
    getOrderPayload(orderId).then((p) => emit('order:created', p)).catch(() => {});
    res.status(201).json({
      orderId,
      tableNumber,
      createdAt: new Date().toISOString(),
      items,
      subtotal,
      serviceFee,
      total,
      paymentMethod: 'QRIS',
      paymentStatus: 'PENDING',
      statusIndex: 0,
      status: ORDER_STATUS_KEYS[0],
    });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    res.status(500).json({ message: err.message });
  } finally {
    if (conn) conn.release();
  }
});

// Get order by ID
app.get('/api/orders/:orderId', async (req, res) => {
  const { orderId } = req.params;
  try {
    const [orderRows] = await pool.query('SELECT * FROM orders WHERE order_id = ?', [
      orderId,
    ]);
    if (orderRows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const [itemRows] = await pool.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [orderId]
    );

    const row = orderRows[0];
    res.json({
      orderId: row.order_id,
      tableNumber: row.table_number,
      createdAt: row.created_at,
      subtotal: row.subtotal,
      serviceFee: row.service_fee,
      total: row.total,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      statusIndex: row.status_index,
      status: ORDER_STATUS_KEYS[row.status_index] || ORDER_STATUS_KEYS[0],
      items: itemRows.map((i) => ({
        id: i.product_id,
        name: i.product_name,
        price: i.price,
        quantity: i.quantity,
        selectedOption: i.selected_option,
        note: i.note,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update order status: kitchen/waiter move paid orders along (order_status);
// the customer tracking demo sets status_index directly.
const STAFF_STATUS_INDEX = { QUEUED: 1, PROCESSING: 2, READY: 3, DELIVERED: 5 };
const STATUS_ROLES = {
  PROCESSING: ['kitchen', 'admin'],
  READY: ['kitchen', 'admin'],
  DELIVERED: ['waiter', 'admin'],
  QUEUED: ['admin'],
};

app.patch(
  '/api/orders/:orderId/status',
  (req, res, next) =>
    req.body?.order_status ? requireStaff('kitchen', 'waiter', 'admin')(req, res, next) : next(),
  async (req, res) => {
    const { orderId } = req.params;
    const { statusIndex, order_status: orderStatus } = req.body || {};

    try {
      let nextIndex;
      if (orderStatus) {
        nextIndex = STAFF_STATUS_INDEX[orderStatus];
        if (nextIndex === undefined) return res.status(400).json({ message: 'Unknown order status' });
        if (!STATUS_ROLES[orderStatus].includes(req.user.role)) {
          return res.status(403).json({ message: 'Forbidden' });
        }
      } else {
        nextIndex = Math.max(0, Math.min(Number(statusIndex ?? 0), ORDER_STATUS_KEYS.length - 1));
      }

      const [result] = await pool.query(
        `UPDATE orders SET status_index = ?
         WHERE order_id = ? ${orderStatus ? "AND payment_status = 'PAID'" : ''}`,
        [nextIndex, orderId]
      );
      const [rows] = await pool.query('SELECT * FROM orders WHERE order_id = ?', [orderId]);
      if (rows.length === 0) return res.status(404).json({ message: 'Order not found' });
      if (orderStatus && result.affectedRows === 0) {
        return res.status(409).json({ message: 'Order has not been paid' });
      }

      const payload = await getOrderPayload(orderId);
      emit('order:updated', payload);
      if (orderStatus === 'READY') emit('order:ready', payload);
      if (orderStatus === 'DELIVERED') emit('order:delivered', payload);

      const row = rows[0];
      res.json({
        orderId: row.order_id,
        tableNumber: row.table_number,
        createdAt: row.created_at,
        subtotal: row.subtotal,
        serviceFee: row.service_fee,
        total: row.total,
        paymentMethod: row.payment_method,
        paymentStatus: row.payment_status,
        statusIndex: row.status_index,
        status: ORDER_STATUS_KEYS[row.status_index] || ORDER_STATUS_KEYS[0],
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// Create QRIS payment session
app.post('/api/payments/qris', async (req, res) => {
  const { orderId, amount } = req.body;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  res.json({
    transactionId: `TRX-${orderId}`,
    orderId,
    amount,
    merchantName: 'AGAM MUSTIKA COFFEE & EATERY',
    nmid: 'ID1020304050607',
    status: 'PENDING',
    expiresAt,
  });
});

// Check QRIS payment status
app.get('/api/payments/:transactionId/status', async (req, res) => {
  const { transactionId } = req.params;
  const orderId = transactionId.replace(/^TRX-/, '');
  try {
    const [rows] = await pool.query(
      'SELECT payment_status FROM orders WHERE order_id = ?',
      [orderId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json({
      transactionId,
      status: rows[0].payment_status,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Customer uploads a QRIS payment proof image
app.post('/api/payments/:orderId/proof', (req, res) => {
  upload.single('proof')(req, res, async (uploadErr) => {
    if (uploadErr) {
      const tooBig = uploadErr.code === 'LIMIT_FILE_SIZE';
      return res
        .status(tooBig ? 413 : 400)
        .json({ message: tooBig ? 'File is too large (max 5 MB)' : uploadErr.message });
    }
    const { orderId } = req.params;
    const file = req.file;
    if (!file) return res.status(400).json({ message: 'Proof image is required' });
    if (!/^image\//.test(file.mimetype)) {
      return res.status(400).json({ message: 'Proof must be an image' });
    }
    try {
      const [orders] = await pool.query('SELECT order_id FROM orders WHERE order_id = ?', [orderId]);
      if (orders.length === 0) return res.status(404).json({ message: 'Order not found' });

      await pool.query(
        `INSERT INTO payment_proofs (order_id, mime_type, data) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE mime_type = VALUES(mime_type), data = VALUES(data), uploaded_at = CURRENT_TIMESTAMP`,
        [orderId, file.mimetype, file.buffer]
      );
      await pool.query(
        "UPDATE orders SET payment_status = 'WAITING_CONFIRMATION' WHERE order_id = ?",
        [orderId]
      );
      getOrderPayload(orderId)
        .then((p) => {
          emit('payment:submitted', p);
          emit('order:updated', p);
        })
        .catch(() => {});
      res.json({
        orderId,
        status: 'WAITING_CONFIRMATION',
        paymentProof: `/api/payments/${encodeURIComponent(orderId)}/proof`,
        uploadedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });
});

// Serve a stored payment proof image
app.get('/api/payments/:orderId/proof', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT mime_type, data FROM payment_proofs WHERE order_id = ?',
      [req.params.orderId]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'No proof uploaded' });
    res.type(rows[0].mime_type).send(rows[0].data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

ensureSchema().catch((err) => console.error('Schema setup failed:', err.message));

server.listen(PORT, () => {
  console.log(`Agam Mustika backend running on port ${PORT}`);
});

import crypto from 'crypto';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import mysql from 'mysql2/promise';

dotenv.config();

const app = express();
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
}

ensureSchema().catch((err) => console.error('Schema setup failed:', err.message));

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
  const matched = DEFAULT_STAFF.find(
    (u) => u.username === String(username).trim().toLowerCase() && u.password === password
  );

  if (!matched) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }

  const user = { id: matched.id, username: matched.username, name: matched.name, role: matched.role };
  res.json({ token: signToken(user), user });
});

app.get('/api/auth/me', requireStaff(), (req, res) => {
  res.json({ user: req.user });
});

// Cashier: orders and payments
async function listOrders({ paymentStatus } = {}) {
  const statuses = paymentStatus ? String(paymentStatus).split(',') : null;
  const [orders] = await pool.query(
    `SELECT o.*, (p.order_id IS NOT NULL) AS has_proof
     FROM orders o LEFT JOIN payment_proofs p ON p.order_id = o.order_id
     ${statuses ? 'WHERE o.payment_status IN (?)' : ''}
     ORDER BY o.created_at DESC LIMIT 200`,
    statuses ? [statuses] : []
  );
  if (orders.length === 0) return [];
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id IN (?)', [
    orders.map((o) => o.order_id),
  ]);
  return orders.map((o) => ({
    id: o.order_id,
    order_code: o.order_id,
    table_number: o.table_number,
    total_price: o.total,
    payment_status: o.payment_status,
    status_index: o.status_index,
    payment_proof: o.has_proof ? `/api/payments/${encodeURIComponent(o.order_id)}/proof` : null,
    confirmed_by_name: o.confirmed_by_name,
    created_at: o.created_at,
    items: items
      .filter((i) => i.order_id === o.order_id)
      .map((i) => ({ id: i.id, menu_name: i.product_name, price: i.price, quantity: i.quantity })),
  }));
}

app.get('/api/orders', requireStaff(), async (req, res) => {
  try {
    res.json(await listOrders({ paymentStatus: req.query.payment_status }));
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
      res.json({ orderId: req.params.orderId, paymentStatus });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
}

app.patch('/api/payments/:orderId/approve', requireStaff('cashier', 'admin'), decidePayment('PAID', 1));
app.patch('/api/payments/:orderId/reject', requireStaff('cashier', 'admin'), decidePayment('REJECTED', 0));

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

// Update order status / cashier payment approval
app.patch('/api/orders/:orderId/status', async (req, res) => {
  const { orderId } = req.params;
  const { statusIndex, paymentStatus } = req.body;

  try {
    const clampedIndex = Math.max(
      0,
      Math.min(Number(statusIndex ?? 0), ORDER_STATUS_KEYS.length - 1)
    );

    await pool.query(
      `UPDATE orders
       SET status_index = ?, payment_status = COALESCE(?, payment_status)
       WHERE order_id = ?`,
      [clampedIndex, paymentStatus || null, orderId]
    );

    const [rows] = await pool.query('SELECT * FROM orders WHERE order_id = ?', [
      orderId,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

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
});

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

app.listen(PORT, () => {
  console.log(`Agam Mustika backend running on port ${PORT}`);
});

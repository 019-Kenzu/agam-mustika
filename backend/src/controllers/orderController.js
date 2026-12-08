import pool from '../config/db.js';
import { emitEvent } from '../utils/socket.js';

function generateOrderCode() {
  const now = new Date();
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `AM-${datePart}-${randomPart}`;
}

async function fetchOrderWithDetails(orderIdOrCode, byCode = false) {
  const field = byCode ? 'o.order_code' : 'o.id';
  const [orders] = await pool.query(
    `SELECT o.*, t.table_number, t.table_code,
            p.id AS payment_id, p.payment_method, p.payment_proof, p.payment_status AS payment_record_status, p.confirmed_by
     FROM orders o
     JOIN tables t ON o.table_id = t.id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE ${field} = ?
     ORDER BY p.id DESC
     LIMIT 1`,
    [orderIdOrCode]
  );

  if (orders.length === 0) return null;
  const order = orders[0];

  const [details] = await pool.query(
    `SELECT od.*, m.menu_name, m.image
     FROM order_details od
     JOIN menus m ON od.menu_id = m.id
     WHERE od.order_id = ?`,
    [order.id]
  );

  return { ...order, items: details };
}

export async function createOrder(req, res) {
  const conn = await pool.getConnection();
  try {
    const { tableCode, tableNumber, items, totalPrice } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order items are required' });
    }

    const tableIdentifier = tableCode || tableNumber;
    if (!tableIdentifier) {
      return res.status(400).json({ message: 'Table code or number is required' });
    }

    const [tables] = await conn.query(
      'SELECT id, table_number, table_code, status FROM tables WHERE table_code = ? OR table_number = ? LIMIT 1',
      [String(tableIdentifier).trim(), String(tableIdentifier).trim()]
    );

    if (tables.length === 0) {
      return res.status(404).json({ message: 'Table not found' });
    }
    if (tables[0].status !== 'active') {
      return res.status(403).json({ message: 'Table is currently inactive' });
    }

    const table = tables[0];
    const orderCode = generateOrderCode();
    const computedTotal =
      totalPrice !== undefined
        ? Number(totalPrice)
        : items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

    await conn.beginTransaction();

    const [orderResult] = await conn.query(
      `INSERT INTO orders (order_code, table_id, total_price, payment_status, order_status)
       VALUES (?, ?, ?, 'PENDING', 'WAITING_PAYMENT')`,
      [orderCode, table.id, computedTotal]
    );
    const orderId = orderResult.insertId;

    for (const item of items) {
      let menuId = Number(item.menuId || item.id);
      const quantity = Number(item.quantity);
      const price = Number(item.price);
      const notes = item.notes ? String(item.notes).trim() : null;
      const itemName = item.name ? String(item.name).trim() : null;

      if (quantity <= 0 || Number.isNaN(price)) {
        throw new Error('Invalid order item');
      }

      if (!menuId || Number.isNaN(menuId)) {
        if (!itemName) {
          throw new Error('Invalid order item');
        }
        const [foundMenus] = await conn.query(
          'SELECT id FROM menus WHERE menu_name = ? LIMIT 1',
          [itemName]
        );
        if (foundMenus.length > 0) {
          menuId = foundMenus[0].id;
        } else {
          const [cats] = await conn.query('SELECT id FROM categories ORDER BY id ASC LIMIT 1');
          const defaultCatId = cats[0]?.id || 1;
          const [insertedMenu] = await conn.query(
            'INSERT INTO menus (category_id, menu_name, description, price, availability) VALUES (?, ?, ?, ?, 1)',
            [defaultCatId, itemName, '', price]
          );
          menuId = insertedMenu.insertId;
        }
      }

      await conn.query(
        `INSERT INTO order_details (order_id, menu_id, quantity, price, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, menuId, quantity, price, notes]
      );
    }

    await conn.query(
      `INSERT INTO payments (order_id, payment_method, payment_status)
       VALUES (?, 'QRIS', 'PENDING')`,
      [orderId]
    );

    await conn.commit();

    const fullOrder = await fetchOrderWithDetails(orderId);
    emitEvent('order:created', fullOrder);
    res.status(201).json(fullOrder);
  } catch (err) {
    await conn.rollback();
    console.error('createOrder error:', err);
    res.status(500).json({ message: err.message || 'Failed to create order' });
  } finally {
    conn.release();
  }
}

export async function getOrders(req, res) {
  try {
    const { order_status, payment_status } = req.query;
    const conditions = [];
    const params = [];

    if (order_status) {
      const statuses = String(order_status).split(',');
      conditions.push(`o.order_status IN (${statuses.map(() => '?').join(',')})`);
      params.push(...statuses);
    }
    if (payment_status) {
      const pStatuses = String(payment_status).split(',');
      conditions.push(`o.payment_status IN (${pStatuses.map(() => '?').join(',')})`);
      params.push(...pStatuses);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [orders] = await pool.query(
      `SELECT o.*, t.table_number, t.table_code,
              p.payment_proof, p.payment_method, p.confirmed_by
       FROM orders o
       JOIN tables t ON o.table_id = t.id
       LEFT JOIN payments p ON p.id = (
         SELECT id FROM payments WHERE order_id = o.id ORDER BY id DESC LIMIT 1
       )
       ${whereClause}
       ORDER BY o.created_at DESC`,
      params
    );

    if (orders.length === 0) {
      return res.json([]);
    }

    const orderIds = orders.map((o) => o.id);
    const [details] = await pool.query(
      `SELECT od.*, m.menu_name, m.image
       FROM order_details od
       JOIN menus m ON od.menu_id = m.id
       WHERE od.order_id IN (${orderIds.map(() => '?').join(',')})`,
      orderIds
    );

    const detailsByOrder = {};
    for (const d of details) {
      if (!detailsByOrder[d.order_id]) detailsByOrder[d.order_id] = [];
      detailsByOrder[d.order_id].push(d);
    }

    const result = orders.map((o) => ({
      ...o,
      items: detailsByOrder[o.id] || [],
    }));

    res.json(result);
  } catch (err) {
    console.error('getOrders error:', err);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
}

export async function getOrderByCode(req, res) {
  try {
    const { orderCode } = req.params;
    const order = await fetchOrderWithDetails(orderCode, true);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json(order);
  } catch (err) {
    console.error('getOrderByCode error:', err);
    res.status(500).json({ message: 'Failed to fetch order' });
  }
}

export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { order_status } = req.body;
    const allowed = ['QUEUED', 'PROCESSING', 'READY', 'DELIVERED', 'CANCELLED'];
    if (!allowed.includes(order_status)) {
      return res.status(400).json({ message: 'Invalid order_status' });
    }

    const [existing] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    await pool.query('UPDATE orders SET order_status = ? WHERE id = ?', [order_status, id]);
    const updated = await fetchOrderWithDetails(id);

    emitEvent('order:updated', updated);
    if (order_status === 'READY') {
      emitEvent('order:ready', updated);
    } else if (order_status === 'DELIVERED') {
      emitEvent('order:delivered', updated);
    }

    res.json(updated);
  } catch (err) {
    console.error('updateOrderStatus error:', err);
    res.status(500).json({ message: 'Failed to update order status' });
  }
}

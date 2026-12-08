import pool from '../config/db.js';
import { emitEvent } from '../utils/socket.js';

export async function uploadPaymentProof(req, res) {
  const conn = await pool.getConnection();
  try {
    const { orderCode } = req.params;
    if (!req.file) {
      return res.status(400).json({ message: 'Payment proof image is required' });
    }

    const [orders] = await conn.query('SELECT * FROM orders WHERE order_code = ?', [orderCode]);
    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const order = orders[0];
    const proofPath = `/uploads/${req.file.filename}`;

    await conn.beginTransaction();

    await conn.query(
      `UPDATE payments
       SET payment_proof = ?, payment_status = 'WAITING_CONFIRMATION'
       WHERE order_id = ?`,
      [proofPath, order.id]
    );

    await conn.query(
      `UPDATE orders
       SET payment_status = 'WAITING_CONFIRMATION', order_status = 'WAITING_CONFIRMATION'
       WHERE id = ?`,
      [order.id]
    );

    await conn.commit();

    const payload = {
      orderId: order.id,
      orderCode: order.order_code,
      payment_status: 'WAITING_CONFIRMATION',
      order_status: 'WAITING_CONFIRMATION',
      payment_proof: proofPath,
    };

    emitEvent('payment:submitted', payload);
    emitEvent('order:updated', payload);

    res.json({ message: 'Payment proof uploaded, waiting for cashier confirmation', ...payload });
  } catch (err) {
    await conn.rollback();
    console.error('uploadPaymentProof error:', err);
    res.status(500).json({ message: 'Failed to upload payment proof' });
  } finally {
    conn.release();
  }
}

export async function getPayments(req, res) {
  try {
    const { status } = req.query;
    const params = [];
    let whereClause = '';
    if (status) {
      whereClause = 'WHERE p.payment_status = ?';
      params.push(status);
    }

    const [rows] = await pool.query(
      `SELECT p.*, o.order_code, o.total_price, o.order_status, o.created_at AS order_created_at,
              t.table_number, t.table_code, u.name AS confirmed_by_name
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       JOIN tables t ON o.table_id = t.id
       LEFT JOIN users u ON p.confirmed_by = u.id
       ${whereClause}
       ORDER BY p.created_at DESC`,
      params
    );

    res.json(rows);
  } catch (err) {
    console.error('getPayments error:', err);
    res.status(500).json({ message: 'Failed to fetch payments' });
  }
}

export async function approvePayment(req, res) {
  const conn = await pool.getConnection();
  try {
    const { orderId } = req.params;
    const cashierId = req.user.id;

    const [orders] = await conn.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE payments
       SET payment_status = 'PAID', confirmed_by = ?
       WHERE order_id = ?`,
      [cashierId, orderId]
    );

    await conn.query(
      `UPDATE orders
       SET payment_status = 'PAID', order_status = 'QUEUED'
       WHERE id = ?`,
      [orderId]
    );

    await conn.commit();

    const [updatedOrders] = await pool.query(
      `SELECT o.*, t.table_number, t.table_code
       FROM orders o
       JOIN tables t ON o.table_id = t.id
       WHERE o.id = ?`,
      [orderId]
    );
    const updatedOrder = updatedOrders[0];

    emitEvent('payment:approved', updatedOrder);
    emitEvent('order:queued', updatedOrder);
    emitEvent('order:updated', updatedOrder);

    res.json({ message: 'Payment approved and order queued for kitchen', order: updatedOrder });
  } catch (err) {
    await conn.rollback();
    console.error('approvePayment error:', err);
    res.status(500).json({ message: 'Failed to approve payment' });
  } finally {
    conn.release();
  }
}

export async function rejectPayment(req, res) {
  const conn = await pool.getConnection();
  try {
    const { orderId } = req.params;
    const cashierId = req.user.id;

    const [orders] = await conn.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE payments
       SET payment_status = 'REJECTED', confirmed_by = ?
       WHERE order_id = ?`,
      [cashierId, orderId]
    );

    await conn.query(
      `UPDATE orders
       SET payment_status = 'REJECTED', order_status = 'CANCELLED'
       WHERE id = ?`,
      [orderId]
    );

    await conn.commit();

    const payload = {
      orderId: Number(orderId),
      orderCode: orders[0].order_code,
      payment_status: 'REJECTED',
      order_status: 'CANCELLED',
    };

    emitEvent('payment:rejected', payload);
    emitEvent('order:updated', payload);

    res.json({ message: 'Payment rejected', ...payload });
  } catch (err) {
    await conn.rollback();
    console.error('rejectPayment error:', err);
    res.status(500).json({ message: 'Failed to reject payment' });
  } finally {
    conn.release();
  }
}

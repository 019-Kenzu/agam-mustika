import pool from '../config/db.js';
import { emitEvent } from '../utils/socket.js';

export async function getComplaints(_req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, o.order_code, t.table_number, u.name AS waiter_name
       FROM complaints c
       JOIN orders o ON c.order_id = o.id
       JOIN tables t ON o.table_id = t.id
       JOIN users u ON c.waiter_id = u.id
       ORDER BY c.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('getComplaints error:', err);
    res.status(500).json({ message: 'Failed to fetch complaints' });
  }
}

export async function createComplaint(req, res) {
  try {
    const { order_id, complaint_message } = req.body;
    const waiter_id = req.user.id;

    if (!order_id || !complaint_message || !complaint_message.trim()) {
      return res.status(400).json({ message: 'order_id and complaint_message are required' });
    }

    const [orders] = await pool.query('SELECT id FROM orders WHERE id = ?', [order_id]);
    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const [result] = await pool.query(
      `INSERT INTO complaints (order_id, waiter_id, complaint_message, status)
       VALUES (?, ?, ?, 'OPEN')`,
      [order_id, waiter_id, complaint_message.trim()]
    );

    const [rows] = await pool.query(
      `SELECT c.*, o.order_code, t.table_number, u.name AS waiter_name
       FROM complaints c
       JOIN orders o ON c.order_id = o.id
       JOIN tables t ON o.table_id = t.id
       JOIN users u ON c.waiter_id = u.id
       WHERE c.id = ?`,
      [result.insertId]
    );

    emitEvent('complaint:created', rows[0]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('createComplaint error:', err);
    res.status(500).json({ message: 'Failed to create complaint' });
  }
}

export async function resolveComplaint(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      `UPDATE complaints SET status = 'RESOLVED' WHERE id = ?`,
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    res.json({ id: Number(id), status: 'RESOLVED' });
  } catch (err) {
    console.error('resolveComplaint error:', err);
    res.status(500).json({ message: 'Failed to resolve complaint' });
  }
}

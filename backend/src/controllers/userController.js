import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

const VALID_ROLES = ['admin', 'cashier', 'kitchen', 'waiter'];

export async function getUsers(_req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, name, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('getUsers error:', err);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
}

export async function createUser(req, res) {
  try {
    const { username, password, name, role } = req.body;
    if (!username || !password || !name || !role) {
      return res.status(400).json({ message: 'All fields (username, password, name, role) are required' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username already exists' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)',
      [username.trim(), password_hash, name.trim(), role]
    );

    res.status(201).json({
      id: result.insertId,
      username: username.trim(),
      name: name.trim(),
      role,
    });
  } catch (err) {
    console.error('createUser error:', err);
    res.status(500).json({ message: 'Failed to create user' });
  }
}

export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { name, role, password } = req.body;

    if (role && !VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }
      const password_hash = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE users SET name = COALESCE(?, name), role = COALESCE(?, role), password_hash = ? WHERE id = ?',
        [name ? name.trim() : null, role || null, password_hash, id]
      );
    } else {
      await pool.query(
        'UPDATE users SET name = COALESCE(?, name), role = COALESCE(?, role) WHERE id = ?',
        [name ? name.trim() : null, role || null, id]
      );
    }

    const [updated] = await pool.query(
      'SELECT id, username, name, role, created_at FROM users WHERE id = ?',
      [id]
    );
    res.json(updated[0]);
  } catch (err) {
    console.error('updateUser error:', err);
    res.status(500).json({ message: 'Failed to update user' });
  }
}

export async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    if (Number(id) === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('deleteUser error:', err);
    res.status(500).json({ message: 'Failed to delete user' });
  }
}

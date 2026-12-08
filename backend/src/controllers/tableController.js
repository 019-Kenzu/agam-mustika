import pool from '../config/db.js';

export async function getTables(_req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM tables ORDER BY table_number ASC');
    res.json(rows);
  } catch (err) {
    console.error('getTables error:', err);
    res.status(500).json({ message: 'Failed to fetch tables' });
  }
}

export async function validateTableByCode(req, res) {
  try {
    const { code } = req.params;
    const [rows] = await pool.query(
      'SELECT id, table_number, table_code, status FROM tables WHERE table_code = ? OR table_number = ?',
      [code, code]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Table not found' });
    }
    const table = rows[0];
    if (table.status !== 'active') {
      return res.status(403).json({ message: 'Table is currently inactive' });
    }
    res.json(table);
  } catch (err) {
    console.error('validateTableByCode error:', err);
    res.status(500).json({ message: 'Failed to validate table' });
  }
}

export async function createTable(req, res) {
  try {
    const { table_number, table_code, status = 'active' } = req.body;
    if (!table_number || !table_code) {
      return res.status(400).json({ message: 'table_number and table_code are required' });
    }
    const [result] = await pool.query(
      'INSERT INTO tables (table_number, table_code, status) VALUES (?, ?, ?)',
      [String(table_number).trim(), String(table_code).trim().toUpperCase(), status]
    );
    res.status(201).json({
      id: result.insertId,
      table_number: String(table_number).trim(),
      table_code: String(table_code).trim().toUpperCase(),
      status,
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Table code already exists' });
    }
    console.error('createTable error:', err);
    res.status(500).json({ message: 'Failed to create table' });
  }
}

export async function updateTable(req, res) {
  try {
    const { id } = req.params;
    const { table_number, table_code, status } = req.body;
    const [result] = await pool.query(
      'UPDATE tables SET table_number = COALESCE(?, table_number), table_code = COALESCE(?, table_code), status = COALESCE(?, status) WHERE id = ?',
      [
        table_number ? String(table_number).trim() : null,
        table_code ? String(table_code).trim().toUpperCase() : null,
        status || null,
        id,
      ]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Table not found' });
    }
    const [rows] = await pool.query('SELECT * FROM tables WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error('updateTable error:', err);
    res.status(500).json({ message: 'Failed to update table' });
  }
}

export async function deleteTable(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM tables WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json({ message: 'Table deleted' });
  } catch (err) {
    console.error('deleteTable error:', err);
    res.status(500).json({ message: 'Cannot delete table that has existing orders' });
  }
}

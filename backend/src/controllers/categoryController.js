import pool from '../config/db.js';

export async function getCategories(_req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    console.error('getCategories error:', err);
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
}

export async function createCategory(req, res) {
  try {
    const { category_name } = req.body;
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ message: 'category_name is required' });
    }
    const [result] = await pool.query(
      'INSERT INTO categories (category_name) VALUES (?)',
      [category_name.trim()]
    );
    res.status(201).json({ id: result.insertId, category_name: category_name.trim() });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Category already exists' });
    }
    console.error('createCategory error:', err);
    res.status(500).json({ message: 'Failed to create category' });
  }
}

export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { category_name } = req.body;
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ message: 'category_name is required' });
    }
    const [result] = await pool.query(
      'UPDATE categories SET category_name = ? WHERE id = ?',
      [category_name.trim(), id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json({ id: Number(id), category_name: category_name.trim() });
  } catch (err) {
    console.error('updateCategory error:', err);
    res.status(500).json({ message: 'Failed to update category' });
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json({ message: 'Category deleted' });
  } catch (err) {
    console.error('deleteCategory error:', err);
    res.status(500).json({ message: 'Cannot delete category that is used by menus' });
  }
}

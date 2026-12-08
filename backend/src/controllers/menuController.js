import pool from '../config/db.js';

export async function getMenus(_req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, c.category_name
       FROM menus m
       JOIN categories c ON m.category_id = c.id
       ORDER BY m.id ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('getMenus error:', err);
    res.status(500).json({ message: 'Failed to fetch menus' });
  }
}

export async function createMenu(req, res) {
  try {
    const { category_id, menu_name, description = '', price, availability = 1 } = req.body;
    if (!category_id || !menu_name || price === undefined) {
      return res.status(400).json({ message: 'category_id, menu_name, and price are required' });
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'Invalid price' });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : req.body.image || null;
    const avail = availability === '0' || availability === false || availability === 0 ? 0 : 1;

    const [result] = await pool.query(
      'INSERT INTO menus (category_id, menu_name, description, price, image, availability) VALUES (?, ?, ?, ?, ?, ?)',
      [Number(category_id), menu_name.trim(), description.trim(), numericPrice, imagePath, avail]
    );

    const [rows] = await pool.query(
      `SELECT m.*, c.category_name FROM menus m JOIN categories c ON m.category_id = c.id WHERE m.id = ?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('createMenu error:', err);
    res.status(500).json({ message: 'Failed to create menu' });
  }
}

export async function updateMenu(req, res) {
  try {
    const { id } = req.params;
    const { category_id, menu_name, description, price, availability } = req.body;

    const [existing] = await pool.query('SELECT * FROM menus WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Menu not found' });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : req.body.image ?? existing[0].image;
    const avail =
      availability === undefined
        ? existing[0].availability
        : availability === '0' || availability === false || availability === 0
        ? 0
        : 1;

    await pool.query(
      `UPDATE menus
       SET category_id = COALESCE(?, category_id),
           menu_name = COALESCE(?, menu_name),
           description = COALESCE(?, description),
           price = COALESCE(?, price),
           image = ?,
           availability = ?
       WHERE id = ?`,
      [
        category_id ? Number(category_id) : null,
        menu_name ? menu_name.trim() : null,
        description !== undefined ? description.trim() : null,
        price !== undefined ? Number(price) : null,
        imagePath,
        avail,
        id,
      ]
    );

    const [rows] = await pool.query(
      `SELECT m.*, c.category_name FROM menus m JOIN categories c ON m.category_id = c.id WHERE m.id = ?`,
      [id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error('updateMenu error:', err);
    res.status(500).json({ message: 'Failed to update menu' });
  }
}

export async function deleteMenu(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM menus WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Menu not found' });
    }
    res.json({ message: 'Menu deleted' });
  } catch (err) {
    console.error('deleteMenu error:', err);
    res.status(500).json({ message: 'Cannot delete menu that is referenced by orders' });
  }
}

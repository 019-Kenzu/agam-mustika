import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import pool from './config/db.js';

dotenv.config();

async function seed() {
  try {
    const defaultUsers = [
      { username: 'admin', password: 'password123', name: 'Agam Admin', role: 'admin' },
      { username: 'cashier', password: 'password123', name: 'Siti Cashier', role: 'cashier' },
      { username: 'kitchen', password: 'password123', name: 'Budi Kitchen', role: 'kitchen' },
      { username: 'waiter', password: 'password123', name: 'Andi Waiter', role: 'waiter' },
    ];

    for (const u of defaultUsers) {
      const hash = await bcrypt.hash(u.password, 10);
      await pool.query(
        `INSERT INTO users (username, password_hash, name, role)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role)`,
        [u.username, hash, u.name, u.role]
      );
    }

    const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM menus');
    if (count === 0) {
      const [cats] = await pool.query('SELECT id, category_name FROM categories');
      const catMap = Object.fromEntries(cats.map((c) => [c.category_name, c.id]));

      const sampleMenus = [
        [catMap['Coffee'] || 1, 'Kopi Susu Agam', 'Signature palm sugar espresso with creamy fresh milk', 24000, null, 1],
        [catMap['Coffee'] || 1, 'Teh Tarik Aceh', 'Pulled spiced milk tea served hot or iced', 20000, null, 1],
        [catMap['Non-Coffee'] || 2, 'Es Teh Manis', 'Classic Indonesian sweet iced tea', 10000, null, 1],
        [catMap['Non-Coffee'] || 2, 'STMJ Hangat', 'Milk, honey, egg, and ginger tonic', 22000, null, 1],
        [catMap['Food'] || 3, 'Nasi Goreng Agam', 'Wok-fried rice with signature spices, egg, and crackers', 32000, null, 1],
        [catMap['Food'] || 3, 'Chicken Katsu Mentai', 'Crispy chicken katsu topped with torched mentai sauce', 36000, null, 1],
        [catMap['Food'] || 3, 'Sate Taichan', 'Grilled spiced chicken skewers with sambal and lime', 30000, null, 1],
        [catMap['Snack'] || 4, 'Roti Canai', 'Flaky flatbread served with curry or condensed milk', 18000, null, 1],
      ];

      for (const m of sampleMenus) {
        await pool.query(
          'INSERT INTO menus (category_id, menu_name, description, price, image, availability) VALUES (?, ?, ?, ?, ?, ?)',
          m
        );
      }
    }

    console.log('Seed completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();

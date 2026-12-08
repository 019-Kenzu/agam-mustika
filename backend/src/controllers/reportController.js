import pool from '../config/db.js';

export async function getSummary(_req, res) {
  try {
    const [[todayStats]] = await pool.query(
      `SELECT
         COUNT(*) AS today_orders,
         COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_price ELSE 0 END), 0) AS today_revenue
       FROM orders
       WHERE DATE(created_at) = CURDATE()`
    );

    const [[orderStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_price ELSE 0 END), 0) AS total_revenue,
         SUM(CASE WHEN payment_status = 'WAITING_CONFIRMATION' THEN 1 ELSE 0 END) AS pending_payments,
         SUM(CASE WHEN order_status IN ('QUEUED', 'PROCESSING') THEN 1 ELSE 0 END) AS active_kitchen_orders
       FROM orders`
    );

    const [[complaintStats]] = await pool.query(
      `SELECT COUNT(*) AS open_complaints FROM complaints WHERE status = 'OPEN'`
    );

    const [dailyRecap] = await pool.query(
      `SELECT
         DATE_FORMAT(created_at, '%Y-%m-%d') AS period,
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_price ELSE 0 END), 0) AS total_revenue
       FROM orders
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
       ORDER BY period DESC
       LIMIT 30`
    );

    const [weeklyRecap] = await pool.query(
      `SELECT
         CONCAT(DATE_FORMAT(created_at, '%Y-%m'), ' · Week ', FLOOR((DAYOFMONTH(created_at) - 1) / 7) + 1) AS period,
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_price ELSE 0 END), 0) AS total_revenue
       FROM orders
       GROUP BY CONCAT(DATE_FORMAT(created_at, '%Y-%m'), ' · Week ', FLOOR((DAYOFMONTH(created_at) - 1) / 7) + 1)
       ORDER BY MIN(created_at) DESC
       LIMIT 12`
    );

    const [monthlyRecap] = await pool.query(
      `SELECT
         DATE_FORMAT(created_at, '%Y-%m') AS period,
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_price ELSE 0 END), 0) AS total_revenue
       FROM orders
       GROUP BY DATE_FORMAT(created_at, '%Y-%m')
       ORDER BY period DESC
       LIMIT 12`
    );

    const mapRecap = (rows) =>
      rows.map((r) => ({
        period: r.period,
        totalOrders: Number(r.total_orders || 0),
        totalRevenue: Number(r.total_revenue || 0),
      }));

    res.json({
      todayOrders: Number(todayStats.today_orders || 0),
      todayRevenue: Number(todayStats.today_revenue || 0),
      totalOrders: Number(orderStats.total_orders || 0),
      totalRevenue: Number(orderStats.total_revenue || 0),
      pendingPayments: Number(orderStats.pending_payments || 0),
      activeKitchenOrders: Number(orderStats.active_kitchen_orders || 0),
      openComplaints: Number(complaintStats.open_complaints || 0),
      dailyRecap: mapRecap(dailyRecap),
      weeklyRecap: mapRecap(weeklyRecap),
      monthlyRecap: mapRecap(monthlyRecap),
    });
  } catch (err) {
    console.error('getSummary error:', err);
    res.status(500).json({ message: 'Failed to fetch summary' });
  }
}

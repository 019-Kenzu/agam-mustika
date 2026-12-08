const STORAGE_KEY = 'agam_mustika_orders';
const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

export const ORDER_STATUS_STEPS = [
  { key: 'PAYMENT_SUCCESSFUL', label: 'Payment Successful', description: 'Your QRIS payment has been verified.' },
  { key: 'ORDER_RECEIVED', label: 'Order Received', description: 'The kitchen has received your order.' },
  { key: 'PREPARING_ORDER', label: 'Preparing Your Order', description: 'Our baristas and chefs are crafting your items.' },
  { key: 'ORDER_READY', label: 'Order Ready', description: 'Your order is plated and ready for service.' },
  { key: 'DELIVERING', label: 'Delivering to Your Table', description: 'Our team is bringing your order to your table.' },
  { key: 'COMPLETED', label: 'Order Completed', description: 'Enjoy your meal at Agam Mustika.' },
];

function readOrders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeOrders(orders) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

function generateOrderId() {
  const now = new Date();
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `AM-${datePart}-${randomPart}`;
}

export async function createOrder({ tableNumber, items, subtotal, serviceFee, total }) {
  if (API_URL) {
    const res = await fetch(`${API_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableNumber, items, subtotal, serviceFee, total }),
    });
    if (!res.ok) throw new Error('Failed to create order');
    const order = await res.json();
    localStorage.setItem('agam_mustika_last_order_id', order.orderId);
    return order;
  }

  // Fallback local simulation when VITE_API_URL is not set
  await new Promise((resolve) => setTimeout(resolve, 450));
  const orderId = generateOrderId();
  const order = {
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
    status: ORDER_STATUS_STEPS[0].key,
  };

  const orders = readOrders();
  orders[orderId] = order;
  writeOrders(orders);
  localStorage.setItem('agam_mustika_last_order_id', orderId);
  return order;
}

export async function getOrderById(orderId) {
  if (API_URL) {
    const res = await fetch(`${API_URL}/api/orders/${encodeURIComponent(orderId)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Failed to fetch order');
    return res.json();
  }

  await new Promise((resolve) => setTimeout(resolve, 250));
  const orders = readOrders();
  return orders[orderId] || null;
}

export function getLastOrderId() {
  return localStorage.getItem('agam_mustika_last_order_id') || null;
}

export async function updateOrderProgress(orderId, statusIndex, paymentStatus) {
  if (API_URL) {
    const res = await fetch(`${API_URL}/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statusIndex, paymentStatus }),
    });
    if (!res.ok) throw new Error('Failed to update order status');
    return res.json();
  }

  const orders = readOrders();
  const existing = orders[orderId];
  if (!existing) return null;

  const clampedIndex = Math.max(0, Math.min(statusIndex, ORDER_STATUS_STEPS.length - 1));
  const updated = {
    ...existing,
    statusIndex: clampedIndex,
    status: ORDER_STATUS_STEPS[clampedIndex].key,
    ...(paymentStatus ? { paymentStatus } : {}),
  };

  orders[orderId] = updated;
  writeOrders(orders);
  return updated;
}

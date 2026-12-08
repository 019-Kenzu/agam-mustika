import { apiFetch } from './api';

export const ORDER_STATUS_STEPS = [
  { key: 'PAYMENT_SUCCESSFUL', label: 'Payment Successful', description: 'Your QRIS payment has been verified.' },
  { key: 'ORDER_RECEIVED', label: 'Order Received', description: 'The kitchen has received your order.' },
  { key: 'PREPARING_ORDER', label: 'Preparing Your Order', description: 'Our baristas and chefs are crafting your items.' },
  { key: 'ORDER_READY', label: 'Order Ready', description: 'Your order is plated and ready for service.' },
  { key: 'DELIVERING', label: 'Delivering to Your Table', description: 'Our team is bringing your order to your table.' },
  { key: 'COMPLETED', label: 'Order Completed', description: 'Enjoy your meal at Agam Mustika.' },
];

const BACKEND_STATUS_TO_INDEX = {
  WAITING_PAYMENT: 0,
  WAITING_CONFIRMATION: 0,
  QUEUED: 1,
  PROCESSING: 2,
  READY: 3,
  DELIVERED: 5,
  CANCELLED: 0,
};

function mapBackendOrder(order) {
  if (!order) return null;
  const statusIndex = BACKEND_STATUS_TO_INDEX[order.order_status] ?? 0;
  return {
    id: order.id,
    orderId: order.order_code,
    tableNumber: order.table_number,
    tableCode: order.table_code,
    createdAt: order.created_at,
    items: (order.items || []).map((item) => ({
      id: item.menu_id,
      name: item.menu_name,
      quantity: item.quantity,
      price: Number(item.price),
      notes: item.notes,
      image: item.image,
    })),
    total: Number(order.total_price),
    paymentMethod: order.payment_method || 'QRIS',
    paymentStatus: order.payment_status,
    orderStatus: order.order_status,
    statusIndex,
    status: ORDER_STATUS_STEPS[statusIndex]?.key || 'PAYMENT_SUCCESSFUL',
  };
}

export async function createOrder({ tableNumber, tableCode, items, total }) {
  const data = await apiFetch('/orders', {
    method: 'POST',
    body: JSON.stringify({
      tableCode: tableCode || tableNumber,
      tableNumber,
      items: items.map((item) => ({
        menuId: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        notes: item.notes || '',
      })),
      totalPrice: total,
    }),
  });

  localStorage.setItem('agam_mustika_last_order_id', data.order_code);
  return mapBackendOrder(data);
}

export async function getOrderById(orderCode) {
  try {
    const data = await apiFetch(`/orders/code/${orderCode}`);
    return mapBackendOrder(data);
  } catch {
    return null;
  }
}

export function getLastOrderId() {
  return localStorage.getItem('agam_mustika_last_order_id') || null;
}

export async function updateOrderProgress() {
  return null;
}

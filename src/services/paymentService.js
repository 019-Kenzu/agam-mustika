import { apiFetch } from './api';

export async function createQrisSession(order) {
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  return {
    transactionId: `TRX-${order.orderId}`,
    orderId: order.orderId,
    amount: order.total,
    merchantName: 'AGAM MUSTIKA COFFEE & EATERY',
    nmid: 'ID1020304050607',
    status: order.paymentStatus || 'PENDING',
    expiresAt,
    qrisReference: `00020101021226580016ID.CO.AGAMMUSTIKA.WWW0118936009140000000000520458125303360540${order.total}5802ID5912AGAM MUSTIKA6007JAKARTA6304`,
  };
}

export async function uploadPaymentProof(orderCode, file) {
  const formData = new FormData();
  formData.append('payment_proof', file);
  return apiFetch(`/payments/${orderCode}/proof`, {
    method: 'POST',
    body: formData,
  });
}

export async function verifyQrisPayment(transactionId) {
  return {
    transactionId,
    status: 'WAITING_CONFIRMATION',
    paidAt: new Date().toISOString(),
  };
}

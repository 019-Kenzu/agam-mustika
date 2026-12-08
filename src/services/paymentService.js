const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

export async function createQrisSession(order) {
  if (API_URL) {
    const res = await fetch(`${API_URL}/api/payments/qris`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: order.orderId, amount: order.total }),
    });
    if (!res.ok) throw new Error('Failed to create QRIS session');
    return res.json();
  }

  // Fallback local simulation when VITE_API_URL is not set
  await new Promise((resolve) => setTimeout(resolve, 400));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  return {
    transactionId: `TRX-${order.orderId}`,
    orderId: order.orderId,
    amount: order.total,
    merchantName: 'AGAM MUSTIKA COFFEE & EATERY',
    nmid: 'ID1020304050607',
    status: 'PENDING',
    expiresAt,
  };
}

export async function verifyQrisPayment(transactionId) {
  if (API_URL) {
    const res = await fetch(
      `${API_URL}/api/payments/${encodeURIComponent(transactionId)}/status`
    );
    if (!res.ok) throw new Error('Failed to verify payment');
    return res.json();
  }

  await new Promise((resolve) => setTimeout(resolve, 350));
  return {
    transactionId,
    status: 'PAID',
    paidAt: new Date().toISOString(),
  };
}

export async function uploadPaymentProof(orderId, file) {
  if (API_URL) {
    const formData = new FormData();
    formData.append('proof', file);
    const res = await fetch(
      `${API_URL}/api/payments/${encodeURIComponent(orderId)}/proof`,
      {
        method: 'POST',
        body: formData,
      }
    );
    if (!res.ok) throw new Error('Failed to upload payment proof');
    return res.json();
  }

  await new Promise((resolve) => setTimeout(resolve, 400));
  return {
    orderId,
    status: 'PROOF_UPLOADED',
    uploadedAt: new Date().toISOString(),
  };
}

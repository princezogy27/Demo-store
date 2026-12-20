import supabase from './db-client.js';
import { cors } from './auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { action, reference, orderNumber } = req.body || {};
    const secret = process.env.PAYSTACK_SECRET_KEY || '';
    const hasRealSecret = secret.startsWith('sk_');

    // Demo mode is not a payment. Nothing is marked as paid without a real Paystack check.
    if (!hasRealSecret) {
      return res.status(503).json({
        verified: false,
        simulated: true,
        error: 'Paystack is not configured. Add PAYSTACK_SECRET_KEY on the server to accept card payments.',
      });
    }

    if (action === 'verify') {
      if (!reference) return res.status(400).json({ error: 'reference required' });
      if (String(reference).startsWith('ESKDEMO')) {
        return res.status(400).json({ verified: false, status: 'failed', error: 'Demo references are not real payments' });
      }
      if (!orderNumber) return res.status(400).json({ error: 'orderNumber required' });

      const { data: order, error: oErr } = await supabase.from('orders').select('id,order_number,total,payment_status').eq('order_number', orderNumber).maybeSingle();
      if (oErr) throw oErr;
      if (!order) return res.status(404).json({ error: 'Order not found' });
      if (order.payment_status === 'paid') return res.status(200).json({ verified: true, status: 'success', reference });

      const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${secret}` },
      });
      const j = await r.json();
      if (!j.data || j.data.status !== 'success') {
        return res.status(200).json({ verified: false, status: (j.data && j.data.status) || 'failed', reference });
      }
      // Paystack sends the amount in kobo. It must match the order total exactly.
      const paidAmount = Number(j.data.amount) / 100;
      const orderTotal = Number(order.total);
      if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - orderTotal) > 0.01) {
        return res.status(400).json({ verified: false, status: 'amount_mismatch', reference, error: 'Paid amount does not match the order total' });
      }
      const metaOrder = j.data.metadata && (j.data.metadata.orderNumber || j.data.metadata.order_number);
      if (metaOrder && String(metaOrder) !== String(order.order_number)) {
        return res.status(400).json({ verified: false, status: 'order_mismatch', reference, error: 'Payment is for a different order' });
      }

      const { error: uErr } = await supabase.from('orders').update({ payment_status: 'paid' }).eq('id', order.id);
      if (uErr) throw uErr;
      return res.status(200).json({ verified: true, status: 'success', reference });
    }

    // initialize: take the amount from the order on the server, never from the browser.
    if (action !== 'initialize') return res.status(400).json({ error: 'Unknown action' });
    if (!orderNumber) return res.status(400).json({ error: 'orderNumber required' });
    const { data: order, error: oErr } = await supabase.from('orders').select('order_number,total,email,payment_status').eq('order_number', orderNumber).maybeSingle();
    if (oErr) throw oErr;
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.payment_status === 'paid') return res.status(409).json({ error: 'This order is already paid' });

    const ref = reference || order.order_number;
    const r = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: order.email || 'customer@eskimi.ng',
        amount: Math.round(Number(order.total) * 100),
        reference: ref,
        metadata: { orderNumber: order.order_number },
      }),
    });
    const j = await r.json();
    if (!j.status) return res.status(500).json({ error: j.message || 'Paystack init failed' });
    return res.status(200).json({ authorization_url: j.data.authorization_url, reference: j.data.reference, simulated: false });
  } catch (err) {
    console.error('paystack API', err);
    return res.status(500).json({ error: err.message });
  }
}

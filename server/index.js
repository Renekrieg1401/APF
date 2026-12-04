// APF·Monitor Subscription-Bridge — Scaffold, analog careinsight/server/index.js
// Status: NICHT deployt, NICHT live — läuft nur mit echtem STRIPE_SECRET_KEY (s. .env.example).
// Offen (René-Entscheidung, bewusst NICHT eigenmächtig entschieden):
//   1) Was genau steckt hinter dem Abo? (APF·Monitor ist statisch/eingefroren — Abo-Wert noch unklar)
//   2) Mindestlaufzeit? Hier bewusst OHNE Mindestlaufzeit voreingestellt (monatlich kündbar) —
//      konservativster Default, keine 6-Monats-Bindung wie bei careinsight ungefragt übernommen.

import express from 'express';
import Stripe from 'stripe';

const PORT = process.env.PORT || 3010;
const WITHDRAWAL_DAYS = 14;
const PRICE_CENTS = 375; // 3,75 €/Monat
const PRODUCT_NAME = 'APF·Monitor Pro';

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('STRIPE_SECRET_KEY fehlt — .env aus .env.example anlegen. Server startet trotzdem (Health-Check bleibt erreichbar), Zahlungs-Routen liefern 503.');
}
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const SITE_URL = process.env.SITE_URL || 'http://localhost:8793';

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', stripeConfigured: Boolean(stripe) });
});

app.post('/api/create-checkout-session', async (_req, res) => {
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{
        price_data: {
          currency: 'eur',
          product_data: { name: PRODUCT_NAME },
          unit_amount: PRICE_CENTS,
          recurring: { interval: 'month' },
        },
        quantity: 1,
      }],
      success_url: `${SITE_URL}/?checkout=success`,
      cancel_url: `${SITE_URL}/?checkout=cancelled`,
    });
    return res.json({ url: session.url });
  } catch (err) {
    console.error('checkout_session_failed', err);
    return res.status(500).json({ error: 'checkout_session_failed', message: err.message });
  }
});

// 14-Tage-Widerruf: voller, prüfungsfreier Refund. Danach jederzeit zum Monatsende kündbar
// (kein Mindestlaufzeit-Default — s. Kopfkommentar).
app.post('/api/refund', async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  const { subscriptionId } = req.body || {};
  if (!subscriptionId) return res.status(400).json({ error: 'subscriptionId_required' });

  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const daysSinceStart = (Date.now() - subscription.created * 1000) / 86400000;

    if (daysSinceStart > WITHDRAWAL_DAYS) {
      return res.status(403).json({
        error: 'withdrawal_period_expired',
        message: `Widerrufsfrist (${WITHDRAWAL_DAYS} Tage) abgelaufen. Jederzeit zum Monatsende kündbar (POST /api/cancel) — kein automatischer Refund außerhalb der Widerrufsfrist.`,
      });
    }

    const invoice = await stripe.invoices.retrieve(subscription.latest_invoice);
    const refund = await stripe.refunds.create({
      payment_intent: invoice.payment_intent,
      reason: 'requested_by_customer',
    });
    const cancelled = await stripe.subscriptions.cancel(subscriptionId);

    return res.json({
      status: 'refunded',
      refundId: refund.id,
      amountCents: refund.amount,
      accessStatus: cancelled.status === 'canceled' ? 'inactive' : 'unknown',
    });
  } catch (err) {
    console.error('refund_failed', err);
    return res.status(500).json({ error: 'refund_failed', message: err.message });
  }
});

// Reguläre Kündigung zum Laufzeitende (außerhalb der Widerrufsfrist) — monatlich kündbar.
app.post('/api/cancel', async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  const { subscriptionId } = req.body || {};
  if (!subscriptionId) return res.status(400).json({ error: 'subscriptionId_required' });
  try {
    const updated = await stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: true });
    return res.json({ status: 'cancel_scheduled', periodEnd: updated.current_period_end });
  } catch (err) {
    return res.status(404).json({ error: 'subscription_not_found' });
  }
});

// Subscription-Status — Stripe-Status IST der Zugangsstatus (analog careinsight-Muster).
// TODO: echte Kunden-/Geräte-Identität nötig (kein Login-/Account-System auf APF·Monitor).
app.get('/api/subscription-status', async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'stripe_not_configured' });
  const { subscriptionId } = req.query;
  if (!subscriptionId) return res.status(400).json({ error: 'subscriptionId_required' });
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    res.json({ active: subscription.status === 'active' });
  } catch (err) {
    res.status(404).json({ error: 'subscription_not_found' });
  }
});

app.listen(PORT, () => console.log(`APF Subscription-Bridge läuft auf Port ${PORT} (Preis: ${PRICE_CENTS / 100} €/Monat)`));

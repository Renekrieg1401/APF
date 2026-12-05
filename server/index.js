// APF·Monitor Subscription-Bridge — Scaffold, analog careinsight/server/index.js
// Status (business-finance-Fund 2026-12-05): Dieser Prozess LÄUFT bereits live
// als systemd-Service `apf-api.service` (für die Push-Benachrichtigungen) —
// NUR der Stripe-/Abo-Teil ist weiterhin inaktiv, da kein STRIPE_SECRET_KEY
// gesetzt ist (Zahlungs-Routen liefern 503, s. unten). Kein Checkout-Button
// im Frontend, also keine Irreführung von Besuchern — aber dieser Kommentar
// war zuvor pauschal "nicht deployt/nicht live" und damit stale.
// Offen (René-Entscheidung, bewusst NICHT eigenmächtig entschieden):
//   1) Was genau steckt hinter dem Abo? (APF·Monitor ist statisch/eingefroren — Abo-Wert noch unklar)
//   2) Mindestlaufzeit? Hier bewusst OHNE Mindestlaufzeit voreingestellt (monatlich kündbar) —
//      konservativster Default, keine 6-Monats-Bindung wie bei careinsight ungefragt übernommen.

import express from 'express';
import Stripe from 'stripe';
import * as webpush from 'web-push';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3010;
const WITHDRAWAL_DAYS = 14;
const PRICE_CENTS = 375; // 3,75 €/Monat
const PRODUCT_NAME = 'APF·Monitor Pro';

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('STRIPE_SECRET_KEY fehlt — .env aus .env.example anlegen. Server startet trotzdem (Health-Check bleibt erreichbar), Zahlungs-Routen liefern 503.');
}
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const SITE_URL = process.env.SITE_URL || 'http://localhost:8793';

// ── Push-Benachrichtigungen (Web Push, VAPID) ──
// Scaffold-Teil ist NICHT funktionsfähig ohne echte Keys (Stripe) — der Push-Teil
// IST ohne weitere externe Accounts voll funktionsfähig, benötigt nur einen
// vertrauenswürdigen HTTPS-Kontext beim Abonnenten (s. CLAUDE.md § SSL-Blocker).
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const PUSH_NOTIFY_SECRET = process.env.PUSH_NOTIFY_SECRET || '';
const SUBS_FILE = path.join(__dirname, 'push-subscriptions.json');

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails('mailto:pflegefaktencheck@gmail.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
} else {
  console.error('VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY fehlen — .env aus .env.example füllen. Push-Routen liefern 503, bis das gesetzt ist.');
}

function loadSubs() {
  try { return JSON.parse(fs.readFileSync(SUBS_FILE, 'utf8')); } catch (_) { return []; }
}
function saveSubs(subs) {
  // security-privacy-Fund: Subscriptions enthalten geräte-/personenbezogene Push-
  // Endpoints — Datei analog .env auf 600 beschränken (mode greift nur beim
  // erstmaligen Anlegen; bei bereits bestehender Datei zusätzlich explizit chmod).
  fs.writeFileSync(SUBS_FILE, JSON.stringify(subs, null, 2) + '\n', { mode: 0o600 });
  try { fs.chmodSync(SUBS_FILE, 0o600); } catch (_) {}
}

// Konstante Laufzeit unabhängig von Übereinstimmungslänge/-position (security-
// privacy-Fund: naiver `!==`-Vergleich auf ein Secret ist ein Timing-Seitenkanal).
function timingSafeEqualStrings(a, b) {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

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

app.get('/api/push/vapid-public-key', (_req, res) => {
  if (!VAPID_PUBLIC_KEY) return res.status(503).json({ error: 'push_not_configured' });
  res.json({ publicKey: VAPID_PUBLIC_KEY });
});

app.post('/api/push/subscribe', (req, res) => {
  const sub = req.body;
  if (!sub || !sub.endpoint) return res.status(400).json({ error: 'invalid_subscription' });
  const subs = loadSubs();
  if (!subs.some((s) => s.endpoint === sub.endpoint)) {
    subs.push(sub);
    saveSubs(subs);
  }
  res.json({ status: 'subscribed', total: subs.length });
});

app.post('/api/push/unsubscribe', (req, res) => {
  const { endpoint } = req.body || {};
  if (!endpoint) return res.status(400).json({ error: 'endpoint_required' });
  const subs = loadSubs().filter((s) => s.endpoint !== endpoint);
  saveSubs(subs);
  res.json({ status: 'unsubscribed', total: subs.length });
});

// Löst einen Push an alle Abonnenten aus — geschützt durch ein geteiltes Secret
// (nicht öffentlich aufrufbar), gedacht für den Aufruf aus deploy.sh nach einem
// echten Content-Update (s. CLAUDE.md § Push-Benachrichtigungen).
app.post('/api/push/notify', async (req, res) => {
  if (!VAPID_PUBLIC_KEY) return res.status(503).json({ error: 'push_not_configured' });
  const { secret, title, body, url } = req.body || {};
  if (!PUSH_NOTIFY_SECRET || !timingSafeEqualStrings(String(secret || ''), PUSH_NOTIFY_SECRET)) {
    return res.status(403).json({ error: 'forbidden' });
  }
  if (!title || !body) return res.status(400).json({ error: 'title_and_body_required' });

  const subs = loadSubs();
  const payload = JSON.stringify({ title, body, url: url || SITE_URL });
  let sent = 0;
  let removed = 0;
  const survivors = [];
  for (const sub of subs) {
    try {
      await webpush.sendNotification(sub, payload);
      survivors.push(sub);
      sent++;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) {
        removed++; // Subscription ist abgelaufen/widerrufen — entfernen.
      } else {
        survivors.push(sub); // anderer Fehler (z.B. kurzzeitig offline) — behalten, später erneut versuchen.
        console.error('push_send_failed', err.statusCode, err.message);
      }
    }
  }
  saveSubs(survivors);
  res.json({ status: 'sent', sent, removed, remaining: survivors.length });
});

app.listen(PORT, () => console.log(`APF Subscription-Bridge läuft auf Port ${PORT} (Preis: ${PRICE_CENTS / 100} €/Monat)`));

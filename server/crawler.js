#!/usr/bin/env node
// APF·Monitor Primärquellen-Crawler — reines Hash-Diffing, KEINE KI/Anthropic-
// Anbindung (dauerhafte René-Direktive, s. CLAUDE.md). Prüft, ob sich eine
// beobachtete Primärquelle seit dem letzten Lauf inhaltlich verändert hat, und
// schreibt bei Änderung einen Eintrag in pending-changes.json zur MANUELLEN
// Prüfung — extrahiert/generiert NIE selbst einen neuen Beitragstext.
// Vorbild: Projekte/yna-digital/server/scrapers/sgbxiHtml.js (Noise-Entfernung
// + Text-Hash), hier bewusst ohne SQLite/Mailer (nur 1 Quelle, kein Overkill).
//
// Aufruf: `node crawler.js` — einmaliger Lauf, kein eigener Scheduler.
// Wiederkehrende Ausführung (täglich) via systemd-Timer auf dem vServer.

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_FILE = path.join(__dirname, 'crawler-state.json');
const PENDING_FILE = path.join(__dirname, 'pending-changes.json');

// Beobachtungsliste — nur Quellen, die bereits real abgerufen/verifiziert wurden
// (Stand 04.12.2026). Erweiterbar, sobald eine weitere Quelle ebenso verifiziert
// ist (nicht blind ergänzen). type:'html' → Text-Hash (cheerio), type:'pdf' →
// Binär-Hash der Rohdatei (kein Text-Parsing, reiner "Datei hat sich geändert"-Radar,
// analog yna-digital/server/scrapers/binaryHash.js).
const WATCHLIST = [
  {
    id: 'bmg_pnog_verfahrensstand', type: 'html',
    url: 'https://www.bundesgesundheitsministerium.de/service/gesetze-und-verordnungen/detail/pflegeneuordnungsgesetz-pnog',
    label: 'BMG: Pflegeneuordnungsgesetz (PNOG) — Verfahrensstand',
  },
  {
    id: 'bmg_beep_verfahrensstand', type: 'html',
    url: 'https://www.bundesgesundheitsministerium.de/service/gesetze-und-verordnungen/detail/gesetz-befugniserweiterung-entbuerokratisierung-pflege',
    label: 'BMG: BEEP-Gesetz (Befugniserweiterung/Entbürokratisierung Pflege) — Verfahrensstand',
  },
  {
    id: 'pflegearbbv7_volltext', type: 'html',
    url: 'https://www.gesetze-im-internet.de/pflegearbbv_7/BJNR03A0A0026.html',
    label: 'gesetze-im-internet.de: 7. PflegeArbbV (Pflegemindestlohn) — Volltext',
  },
  {
    id: 'md_bund_qpr_teil1a_pdf', type: 'pdf',
    url: 'https://md-bund.de/fileadmin/dokumente/Publikationen/SPV/PV_Qualitaetspruefung/QPR_Teil1a_ambulante_Pflegedienste_2026_07_30.pdf',
    label: 'MD-Bund: QPR Teil 1a (ambulante Pflegedienste)',
  },
  {
    id: 'md_bund_qpr_teil1b_pdf', type: 'pdf',
    url: 'https://md-bund.de/fileadmin/dokumente/Publikationen/SPV/PV_Qualitaetspruefung/QPR_Teil1b_ambulante_Betreuungsdienste_2026_07_30.pdf',
    label: 'MD-Bund: QPR Teil 1b (ambulante Betreuungsdienste)',
  },
];

const NOISE_SELECTORS = [
  'script', 'style', 'nav', 'header', 'footer',
  '[id*="nav" i]', '[class*="nav" i]',
  '[id*="footer" i]', '[class*="footer" i]',
  '[id*="header" i]', '[class*="header" i]',
  '[id*="breadcrumb" i]', '[class*="breadcrumb" i]',
  '[class*="banner" i]', '[class*="cookie" i]',
];

function extractText(html) {
  const $ = cheerio.load(html);
  NOISE_SELECTORS.forEach((sel) => { try { $(sel).remove(); } catch (_) {} });
  const container = $('main').length ? $('main') : ($('#content').length ? $('#content') : $('body'));
  return container.text().replace(/\s+/g, ' ').trim();
}

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function loadJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (_) { return fallback; }
}
function saveJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

async function checkSource(source, state) {
  let res;
  try {
    res = await fetch(source.url, { headers: { 'User-Agent': 'APF-Monitor-Crawler/1.0 (+pflegefaktencheck@gmail.com)' } });
  } catch (err) {
    return { ...source, ok: false, error: 'fetch_failed: ' + err.message };
  }
  if (!res.ok) {
    return { ...source, ok: false, error: 'http_' + res.status };
  }

  let hash, snapshot;
  if (source.type === 'pdf') {
    const buf = Buffer.from(await res.arrayBuffer());
    hash = crypto.createHash('sha256').update(buf).digest('hex');
    snapshot = `Neues/geändertes PDF unter dieser URL erkannt (${source.label}). Kein Text-Parsing — bitte manuell öffnen: ${source.url}`;
  } else {
    const html = await res.text();
    const text = extractText(html);
    hash = sha256(text);
    snapshot = text.slice(0, 2000);
  }

  const prev = state[source.id];
  const changed = Boolean(prev && prev.hash !== hash);
  return { ...source, ok: true, hash, snapshot, changed, firstRun: !prev };
}

async function run() {
  const state = loadJson(STATE_FILE, {});
  const pending = loadJson(PENDING_FILE, []);
  const now = new Date().toISOString();
  let changedCount = 0;

  for (const source of WATCHLIST) {
    const result = await checkSource(source, state);
    if (!result.ok) {
      console.error(`[crawler] Fehler bei ${source.id}: ${result.error}`);
      continue;
    }
    state[source.id] = { hash: result.hash, lastCheckedAt: now };
    if (result.changed) {
      changedCount++;
      pending.push({
        sourceId: source.id,
        label: source.label,
        url: source.url,
        detectedAt: now,
        snapshotExcerpt: result.snapshot,
        status: 'pending_review',
      });
      console.log(`[crawler] ÄNDERUNG ERKANNT: ${source.label} (${source.url}) — Review nötig, s. pending-changes.json`);
    } else if (result.firstRun) {
      console.log(`[crawler] Erster Lauf für ${source.id} — Baseline-Hash gespeichert, kein Vergleich möglich.`);
    } else {
      console.log(`[crawler] Keine Änderung: ${source.id}`);
    }
  }

  saveJson(STATE_FILE, state);
  saveJson(PENDING_FILE, pending);
  console.log(`[crawler] Lauf abgeschlossen: ${WATCHLIST.length} Quelle(n) geprüft, ${changedCount} Änderung(en) erkannt.`);
}

run().then(() => process.exit(0)).catch((err) => {
  console.error('[crawler] Unerwarteter Fehler: ' + err.message);
  process.exit(1);
});

# APF·Monitor — Silo-Governance

**Nachtrag-Registrierung 2026-11-18** (unregistriertes Repo gefunden/importiert,
analog PflegeBox/Arcus/Arbeits-Zeitnachweis-Präzedenzfall).

## Was ist das
Rein clientseitige, statische HTML-Anwendung ("APF Monitor — Ambulante Pflege
Fachjournal") — eine redaktionell kuratierte Fachübersicht für die ambulante
Pflege. **Kein IRIS-Digital-/AERIS-Produkt**, bewusst außerhalb der
Produkthierarchie — Renés privates Projekt.

**Agenten-Zugriff (René-Direktive 2026-12-04):** "Außerhalb der
Produkthierarchie" betrifft nur die Eigentums-/Markenzuordnung, NICHT den
Zugriff der Fachagenten (Root-CLAUDE.md § Agenten-Organigramm) — der volle
Agenten-Katalog (`legal-compliance`, `testing-qa`, `accessibility-a11y`,
`frontend-ui`, `backend-server`, `devops-infra`, `quality-management` u. a.)
ist für dieses Silo ausdrücklich freigegeben, genau wie für jedes andere
Silo. Das Komplexitäts-Gate (Score 1-10, Agent nur nach expliziter
Einzelfall-Freigabe) gilt unverändert fort.

## Architektur (Stand 2026-11-18, nach Umbau)
- Ein einziges `index.html`, kein Backend, keine externe API-Anbindung.
- Zeigt eine feste, redaktionell kuratierte Ausgabe (`buildStaticEdition()`),
  ehrlich gekennzeichnet als "Statische ... Ausgabe · Stand: Juni 2026 · keine
  automatisierte Live-Recherche, keine KI-Generierung".
- Live-Deployment: `http://212.132.117.130/apf-monitor/` bzw. `https://` (self-
  signed, IP-basiert — kein eigener Domainname). Nginx `alias /var/www/apf-
  monitor/`, `auth_basic off` (keine Personendaten, öffentliches Infoangebot).
  Deploy via `scp index.html root@212.132.117.130:/var/www/apf-monitor/`.
- GitHub-Repo `Renekrieg1401/APF` bleibt Quellcode-Verwaltung; GitHub Pages
  war früher die Live-Adresse, ist es laut René-Entscheidung 2026-11-18 nicht
  mehr — der vServer ist jetzt die kanonische Live-Instanz.

## Ursprüngliche Architektur (VERWORFEN, 2026-11-18 René-Direktive "ohne Anthropic")
Ursprünglich sollte die App monatlich automatisch per Anthropic-Claude-API
(mit Web-Search-Tool) ein "Evidenz-Protokoll" recherchieren und generieren,
in `localStorage` archivieren. **Kritischer Fund:** `callAPI()` sendete nie
einen `x-api-key`-Header — jeder Generierungsversuch schlug seit jeher mit
401 fehl, die App fiel bei JEDEM Aufruf auf hartcodierte Demo-Daten zurück,
ohne das sichtbar zu kennzeichnen. René hat sich explizit gegen eine
Anthropic-Anbindung entschieden (auch ein korrekt funktionierender Key hätte
serverseitig gehalten werden müssen — ein API-Key darf nie clientseitig in
einer öffentlichen Seite stehen). Die komplette API-/Websuche-/Scheduling-/
Archiv-Logik wurde entfernt, s. `handoff.md`.

## Wichtig bei jeder künftigen Änderung
- Kein Anthropic/keine externe KI-API — explizite, dauerhafte René-Direktive.
- Jede neue "Ausgabe" ist eine manuelle, redaktionelle Content-Änderung in
  `buildStaticEdition()` (kein automatisierter Regenerierungs-Mechanismus) —
  das `stand`-Feld muss bei jeder inhaltlichen Aktualisierung mitgezogen werden.
- Vor Live-Push: lokal per Playwright verifizieren (0 Konsolenfehler), dann
  auf den vServer deployen — kein GitHub-Pages-Auto-Deploy mehr relevant.

## Nachtrag 2026-12-04 — PWA, PNOG-Kategorie, git-basiertes Deploy, Abo-Scaffold (Claude direkt, Score 6/10)
- **PWA:** `manifest.json`, `sw.js` (Offline-App-Shell-Cache), `icon-192.png`/
  `icon-512.png` (aus bestehendem Apple-Touch-Icon hochskaliert) neu angelegt.
  `<link rel="manifest">` + SW-Registrierung in `index.html` ergänzt.
- **Neue Kategorie „Pflegereform PNOG":** 2 Beiträge, Verfahrensstand gegen die
  echte BMG-Gesetzesseite WebFetch-verifiziert (Stand 20.11.2026: Referenten-
  entwurf → Kabinett → Bundestag 1. Lesung → Bundesrat 1. Durchgang, noch kein
  geltendes Recht), Budgetzahlen aus `care-reform-navigator`-Primärquellen-
  Recherche übernommen (§§36-39/45b SGB XI). Kategorien-/Quellenzähler 8→9
  angepasst, `stand` auf „Dezember 2026".
- **Impressum/Datenschutz final befüllt** (René-Direktive): Verantwortlicher
  René Krieg, Hohenfelsstraße 34, 35232 Dautphetal; E-Mail
  kontakt@pflege-faktencheck.de; keine Telefonnummer (Platzhalter entfernt,
  nicht erforderlich für privates Infoangebot); nicht umsatzsteuerpflichtig;
  unverifizierte „Berufsbezeichnung: Pflegefachkraft"-Behauptung + zugehörige
  Kammer-Zeile entfernt (nie bestätigt, hätte eine falsche geschützte
  Berufsangabe im Impressum bedeutet). „Stand Januar 2025" → „Dezember 2026".
- **Deploy auf git umgestellt:** Server-seitig `git clone` statt `scp` (Repo
  ist public, kein Deploy-Key nötig) — Details zum Ablauf s. `handoff.md`.
- **Abo-Scaffold (`server/`):** analog `careinsight/server/`, Stripe-Checkout
  für 3,75 €/Monat, KEINE Mindestlaufzeit (bewusst konservativerer Default als
  careinsight, nicht ungefragt übernommen), 14-Tage-Widerruf. Nicht deployt,
  kein echter Stripe-Key. Offen: was genau hinter dem Abo steckt (Content ist
  statisch/eingefroren) — René-Entscheidung, nicht von Claude erfunden.
- **Echte tägliche Recherche-Routine (Cloud-Agent, NEU, René-Direktive 2026-12-04):**
  Zusätzlich zum Hash-Diff-Crawler unten gibt es jetzt eine echte, geplante
  Claude-Cloud-Routine (`trig_01XjhvcH1rNhCiGQ3bokXMRB`, "APF-Monitor PNOG
  Tagescheck", täglich 07:00 UTC), die die BMG-PNOG-Seite recherchiert und
  bei echter Änderung NUR den `pnog`-Kategorie-Beitrag in `index.html`
  aktualisiert (streng begrenzter Auftrag, keine Erfindung, kein Server-
  Zugriff — pusht nur nach GitHub). Das ist bewusst NICHT dasselbe wie das
  verbotene "Anthropic-API im laufenden App-Code" aus der Ursprungsarchitektur
  unten: Hier recherchiert/ändert Claude als Entwicklungs-Assistent über
  eine geplante Aufgabe, es gibt keinen API-Key im Browser/Server-Code der
  Webseite selbst und keine Kosten pro Website-Besucher. Separater
  serverseitiger `apf-deploy-pull.timer` (07:30 UTC) holt die Änderungen
  und deployed sie — der Cloud-Agent bekommt nie den SSH-Key des vServers.
- **`server/crawler.js` (NEU, läuft bereits live):** reines Hash-Diffing
  (cheerio+sha256) gegen die BMG-PNOG-Verfahrensseite — KEINE KI/Anthropic,
  erzeugt NIE selbst Beitragstext, meldet nur "Primärquelle hat sich
  geändert" in `pending-changes.json` zur manuellen Prüfung. Läuft täglich
  04:30 UTC via systemd-Timer `apf-crawler.timer` auf dem vServer. Das
  bisherige "Kein Anthropic"-Verbot gilt dadurch unverändert fort — Hash-
  Vergleich ist keine Recherche/Generierung, nur Änderungserkennung.
  Badge/Texte entsprechend von "STATISCHE AUSGABE" auf "TÄGLICH GEPRÜFT"
  korrigiert (vorher sachlich falsch geworden, nachdem das Pro-Abo-Modell
  "tägliche Updates" verspricht).
- **Native Store-Wrapping vorbereitet, noch nicht ausgeführt:** empfohlener Weg
  PWABuilder (pwabuilder.com) — Android via Trusted Web Activity (TWA, direkt
  Play-Store-fähig, braucht `.well-known/assetlinks.json` auf der Domain),
  iOS via generiertem Xcode-Projekt (Capacitor-basiert). Beides braucht reale
  externe Kosten/Accounts (Apple Developer 99 $/Jahr, Google Play 25 $ einmalig)
  — bewusst NICHT eigenmächtig angelegt (Autonomie-Policy: externe API-/Store-
  Kosten eskalieren an René).

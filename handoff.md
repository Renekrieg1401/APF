# Handoff — APF·Monitor, 2026-11-18

## Nachtrag 2026-11-18 (1) — Genesis-Registrierung + kritischer API-Bug behoben + Umbau auf statisch
- **[ERLEDIGT]:** Repo `Renekrieg1401/APF` war unregistriert — geklont nach
  `Projekte/APF/`, `CLAUDE.md`+`handoff.md` neu angelegt, in Root-`CLAUDE.md`
  registriert (bewusst außerhalb der AERIS/IRIS-Digital-Produkthierarchie).
- **[ERLEDIGT] Kritischer Fund:** `callAPI()` sendete nie einen `x-api-key`-
  Header an `api.anthropic.com` — jeder "echte" Generierungsversuch schlug
  seit jeher mit 401 fehl, die App fiel bei jedem Aufruf auf hartcodierte
  Demo-Daten ("[Juni 2026]"-Inhalte) zurück, OHNE das je sichtbar als Demo
  zu kennzeichnen (`isDemo`-Flag wurde berechnet, aber nie gerendert).
- **[ERLEDIGT] Weitere Funde:** Zeitzonen-Inkonsistenz in `buildPrompt()`
  (nutzte Browser-Lokalzeit statt Berlin-Zeit für das Suchfenster — seit der
  Entfernung der API-Logik gegenstandslos); kaputtes Markup
  (`</body></body></body>` ohne `</html>`); toter Code einer unrelated
  ElevenLabs-Sprachausgabefunktion ("Jonas Berger Stimme") mit Domain-
  Tippfehler (`nekrieg1401` statt `renekrieg1401`) und einer verwaisten
  `.btn-tts`-CSS-Regel ohne zugehöriges Element.
- **[ERLEDIGT] René-Entscheidung "ohne Anthropic":** Nach Rückfrage zur
  Architektur (Server-Proxy für den API-Key wäre nötig gewesen, da ein
  API-Key nie clientseitig in einer öffentlichen Seite stehen darf) hat René
  entschieden: keine Anthropic-Anbindung, stattdessen eine statische,
  ehrlich gekennzeichnete Ausgabe. Komplette API-/Websuche-/Monats-
  Scheduling-/Archiv-Logik entfernt (`callAPI`, `extractJsonFromResponse`,
  `buildPrompt`, `generate`, `manualGenerate`, `checkAutoGenerate`,
  `scheduleNextGeneration`, `msUntilNextDue`, `getMonthlyDueUTC`,
  `getBerlinNow`, `isStaleEntry`, kompletter `localStorage`-Archiv-
  Mechanismus, `notify`/`dismissNotif`, Welcome/Loading/Error-UI).
  `buildDemoData` → `buildStaticEdition`, zeigt jetzt direkt und sichtbar
  "Statische, redaktionell kuratierte Ausgabe · Stand: Juni 2026 · keine
  automatisierte Live-Recherche, keine KI-Generierung".
- **[ERLEDIGT] Legal-Texte korrigiert:** AGB §2/§4 (API-Schlüssel-Klausel
  entfernt), Datenschutz §3/§4 (localStorage-API-Key-Abschnitt und
  kompletter Anthropic-Claude-API-Abschnitt entfernt), Haftungsausschluss
  §1/§3 (KI-generiert-Behauptung entfernt) — alle drei waren nach der
  Umstellung sachlich falsch (DSGVO-relevant, da die Erklärung die
  tatsächliche Datenverarbeitung widerspiegeln muss). Paragraphen-Nummerierung
  durchgehend angepasst.
- **[ERLEDIGT] Verifikation:** Playwright-Lauf lokal — 0 Konsolenfehler,
  Journal rendert korrekt (9 Tiles), Sidebar-Toggle funktioniert, Legal-Modal
  öffnet korrekt. Vorher/Nachher nicht per Screenshot dokumentiert (kein
  Nutzer-sichtbarer UI-Vergleich angefordert, nur Bug-Fix).
- **[ERLEDIGT] Deploy auf Renés vServer:** `/var/www/apf-monitor/` (neu
  angelegt), nginx-Vhost-Backup vor Änderung
  (`aeris.bak-<timestamp>-apfadd`), neue `location /apf-monitor/`-Blöcke in
  beiden Server-Blöcken (Port 80 + 443, analog `aeris-learn`-Muster —
  `auth_basic off`, öffentliches Infoangebot ohne Personendaten). Live
  verifiziert: `http://212.132.117.130/apf-monitor/` UND
  `https://212.132.117.130/apf-monitor/` (self-signed), beide byte-identisch
  zur lokalen Datei.
- **[ERLEDIGT]:** Commit `e9a9f00`, gepusht nach `origin/main`
  (`Renekrieg1401/APF`). GitHub Pages ist laut René-Entscheidung nicht mehr
  die kanonische Live-Adresse — der vServer ist es jetzt.
- **[OFFEN]:** Kein `testing-qa`-Agentenlauf (Score ~5/10, direkt von Claude
  per Playwright verifiziert). Impressum/AGB/Datenschutz enthalten weiterhin
  unausgefüllte `[Platzhalter]` (vorbestehend, nicht Teil dieses Auftrags).
  AGB/Datenschutz-"Stand"-Datumsangabe (Januar 2025) nicht aktualisiert (reine
  Kosmetik, keine inhaltliche Falschaussage mehr nach der Bereinigung).
  Kein eigener Domainname für den vServer-Pfad (nur IP-Adresse, self-signed
  Zertifikat auf 443) — falls René das öffentlich bewerben will, wäre ein
  echtes Zertifikat/eine Domain ein sinnvoller nächster Schritt.
- **[KORREKTUR-POTENZIAL]:** Die kuratierten Inhalte selbst (Rechtsstand
  Juni 2026, DNQP/RKI/AWMF-Zitate) wurden inhaltlich NICHT neu geprüft — nur
  die Kennzeichnung als "statisch, Stand Juni 2026" ergänzt. Vor
  Praxiseinsatz mit echten Lesern: fachliche Aktualität gegenprüfen, da die
  Inhalte nicht mehr automatisch aktualisiert werden.

## Nachtrag 2026-12-04 — PWA + PNOG + Impressum final + git-Deploy vorbereitet, Abo/Store-Wrapping offen
- **Fertig, lokal verifiziert (0 Konsolenfehler, Playwright):** PWA (`manifest.json`,
  `sw.js`, Icons), neue Kategorie „Pflegereform PNOG" (2 Beiträge, BMG-Stand
  20.11.2026 verifiziert), Impressum/Datenschutz vollständig befüllt (keine
  Platzhalter mehr), `server/`-Abo-Scaffold (3,75 €/Monat, Stripe, nicht live).
- **Noch NICHT ausgeführt (nächster Schritt):**
  1. Commit + Push nach `Renekrieg1401/APF` (GitHub).
  2. Auf dem vServer: `git clone https://github.com/Renekrieg1401/APF.git
     /opt/apf-monitor-repo`, danach `index.html`, `manifest.json`, `sw.js`,
     `icon-192.png`, `icon-512.png` nach `/var/www/apf-monitor/` kopieren
     (NICHT `CLAUDE.md`/`handoff.md`/`server/` öffentlich servieren).
  3. Live per Playwright gegen `https://212.132.117.130/apf-monitor/`
     gegenprüfen.
- **René-Entscheidung eingeholt + umgesetzt (2026-12-04, später am selben Tag):**
  Commit+Push+Deploy durchgeführt (live verifiziert, Playwright gegen die
  echte HTTPS-URL). Pro/Free-Wertversprechen festgelegt: Pro = sofortiger
  Zugriff auf noch nicht verkündete Gesetzesänderungen, Free = sichtbar erst
  nach Verkündung. **Umgesetzt:** `enacted:false`-Flag auf beide PNOG-
  Beiträge, `isProUser()`-Client-Gate (liest `localStorage.apf_pro_
  subscription_id`), Free sieht nur Titel + Hinweis, Pro den Vollbeitrag.
  Lokal + live Playwright-verifiziert (Free: Body ausgeblendet; Pro-Simulation:
  Body sichtbar). Noch nicht ans `server/`-Backend angebunden (kein echter
  Stripe-Checkout-Flow, der `apf_pro_subscription_id` tatsächlich setzt).
- **NEUER BLOCKER (Live-Fund):** Service-Worker-Registrierung schlägt live
  mit einem Konsolenfehler fehl ("SSL certificate error occurred when
  fetching the script") — der selbstsignierte Zertifikat/IP-Aufbau reicht
  nicht für einen vollwertigen "secure context". Betrifft nicht nur Offline-
  Fähigkeit, sondern blockiert beide Store-Pläne: Android-TWA braucht eine
  echte Digital-Asset-Links-Verifikation (`.well-known/assetlinks.json`)
  über eine vertrauenswürdige HTTPS-Domain, iOS-Wrapping über PWABuilder
  ebenso. **Ohne echte Domain + Let's-Encrypt-Zertifikat ist "beide Stores
  gleichzeitig" technisch nicht sauber umsetzbar.**
  - 3 Domain-Kandidaten per DENIC-Whois geprüft, alle frei:
    `apf-monitor.de`, `apfmonitor.de`, `pflege-fachjournal.de`.
  - Kauf/Registrierung ist eine reale externe Kostenentscheidung (ca. 10-15 €/
    Jahr) — bewusst nicht eigenmächtig vorgenommen, René-Freigabe nötig.
  - PWABuilder-CLI (`@pwabuilder/cli`) steht bereit, kann erst sinnvoll
    laufen, sobald eine echte Domain+Zertifikat existiert.
- **Weiterhin offen:**
  - **René-Entscheidung (2026-12-04):** Vorerst KEINE Domain kaufen — Store-
    Wrapping (iOS+Android) und echtes PWA-Offline bleiben bei IP+selbst-
    signiertem Zertifikat bewusst zurückgestellt. PWABuilder-Recherche/CLI-
    Verfügbarkeit bleibt als vorbereitetes Wissen hier dokumentiert, nicht
    weiterverfolgt bis René das Thema erneut aufgreift.
  - Echter Stripe-Account + Deployment des `server/`-Scaffolds, damit
    `apf_pro_subscription_id` real gesetzt wird.
  - Zeitungsstil-Redesign: 2 Mockups zur Auswahl vorgelegt (Artifact), René-
    Entscheidung noch ausstehend.
  - Archiv-Feature (Pro: vergangene Ausgaben einsehbar) — Konzept noch nicht
    gebaut, braucht eine Snapshot-Logik bei jedem Content-Update.
  - "Tägliche" Update-Kadenz: kein automatisierter Mechanismus gebaut (Root-
    Direktive "kein Anthropic/keine automatisierte Recherche" bleibt in
    Kraft) — ein nicht-KI-basierter Hash-Diff-Crawler analog zum Pflege-
    Faktencheck-Muster (`Projekte/yna-digital`) wäre der nächste technische
    Schritt, sobald René das priorisiert.

## Nachtrag 2026-12-04 (7) — Agentenkette (testing-qa/security-privacy/devops-infra), Push live, UI-Erweiterungen, Deploy-Gate
- **René-Direktive "Gib APF allen Agenten [zur Prüfung]"** — strikt sequenzielle
  Kette begonnen: `testing-qa` → `security-privacy` → `devops-infra` (weitere
  Agenten noch offen, s. u.).
- **testing-qa (2 Funde, behoben):** toter `getRegistrations()`-Unregister-
  Block (`index.html:506-512`, Kommentar "SW deaktiviert") widersprach direkt
  der neuen SW-Registrierung 490 Zeilen weiter unten — entfernt. SSL-Blocker
  bestätigt (bekannt, nicht neu).
- **security-privacy (2 Funde behoben, 2 strukturelle Risiken dokumentiert):**
  Secret-Vergleich für `/api/push/notify` war nicht timing-sicher (`!==`
  statt `crypto.timingSafeEqual`) — behoben. `push-subscriptions.json` jetzt
  mode 0600. Strukturell: (a) Cloud-Routine → Server-Pull-Timer hat kein
  menschliches Review-Gate, (b) geteilter Root-SSH-Key für alle vServer-Silos
  (3. dokumentierter Fund nach AERIS/Arcus, kein APF-spezifisches Problem).
- **devops-infra (alle 5 Infra-Punkte PASS, 2 strukturelle Risiken bewertet):**
  Empfehlung (a) umsetzen (kleiner Aufwand) → **umgesetzt:** `deploy.sh` hat
  jetzt ein Whitelist-Diff-Gate (nur erwartete Dateitypen lösen den Live-Sync
  aus, alles andere stoppt den Sync + loggt eine Warnung, git-Pull selbst
  bleibt unberührt) — mit echtem Testfall (unerwartete Datei) verifiziert.
  Empfehlung (b) NICHT APF-spezifisch fixen, sondern als serverweite
  Entscheidung für alle 5 Silos bündeln — bewusst zurückgestellt.
  Zusätzlicher eigener Fund umgesetzt: `apf-api.service` lief als root ohne
  `User=` — jetzt dedizierter Systemnutzer `apf-api` (nologin), Service läuft
  non-root, Endpoint nach Neustart weiterhin funktionsfähig verifiziert.
- **UI-Erweiterungen (René-Auftrag, strukturiertes XML-Task-Format):**
  Schriftgröße A-/A/A+ (1:1-Mechanik von pflege-faktencheck.de übernommen,
  explizite Referenzquelle), Push-Benachrichtigungen jetzt als echter
  An/Aus-Toggle-Switch statt Button, Scroll-to-Top-Button (ab 500px sichtbar).
  PNOG-"Schwerpunkt"-Kurzzeile um konkretes Stichwort (Verhinderungspflege-
  Ablösung) ergänzt — Volltext war bereits vorher vollständig in der PNOG-
  Rubrik vorhanden, nur die Kurzübersicht war zu knapp.
- **legal-compliance (4 echte Funde behoben):** PNOG-Verfahrensstand UND
  alle 5 Budgetzahlen (§§36-39/45b) direkt gegen den PNOG-Referentenentwurf-
  PDF-Volltext bestätigt (nicht nur Sekundärquelle). BEEP-Verkündungskette
  bestätigt. 4 Funde behoben: (1) Pflegemindestlohn-Bereitschaftsdienst-
  Aussage war irreführend (§2 Abs.5: erst ab 64 Std./Monat volles
  Pflegemindestentgelt, darunter nur allgemeiner Mindestlohn), (2) Impressum
  zitierte veraltetes § 5 TMG statt § 5 DDG, (3) veraltetes § 55 Abs.2 RStV
  statt § 18 MStV, (4) echter Widerspruch: AGB behaupteten "keine
  automatisierte Recherche" während die Datenschutzerklärung die reale
  Crawler-/Cloud-Routine beschreibt — AGB-Text an die Realität angepasst.
  Zusätzlich auf René-Fund hin: neuer PNOG-Beitrag mit echtem
  Verhandlungsstand (1. Lesung 05.11.2026 + Anhörung 25.11.2026, Primärquelle
  bundestag.de) — Opposition/Sachverständigen-Kritik + von Minister Linnemann
  selbst angekündigte Nachbesserung bei Entlastungsbetrag/Verhinderungspflege.
- **Nachtrag (bisher nur Commit-Message/Code-Kommentar, hier nachgeholt):**
  René-Direktive 2026-12-04 "mache jetzt alles offen" — `isProUser()`
  (`index.html`) liefert seither hartcodiert `true`, Pro-Gating-Infrastruktur
  bleibt im Code erhalten und reaktivierbar. Kein Checkout-Button im
  Frontend, keine Preisanzeige im sichtbaren Content — kein täuschender CTA
  (business-finance-bestätigt).
- **business-finance (Preismodell-Konsistenz, 1 Fund behoben):** 3,75€/Monat,
  keine Mindestlaufzeit, 14-Tage-Widerruf — stimmt mit dokumentiertem Modell
  überein. Fund: `server/index.js`-Kopfkommentar behauptete weiterhin "NICHT
  deployt, NICHT live", obwohl `apf-api.service` (derselbe Prozess, für Push)
  bereits live läuft — nur der Stripe-/Abo-Teil ist mangels Key inaktiv.
  Kommentar korrigiert. Offen (kein Blocker, da kein Checkout-Button
  existiert): AGB enthalten noch keine Widerrufsbelehrung/Preis-Klausel —
  vor einem echten Stripe-Go-Live nachzuholen, nicht vorher.
- **accessibility-a11y (1 Kontrast-Fail + 4 Touch-Target-Unterschreitungen,
  alle behoben):** `#status-bar`-Textfarbe war 2,59:1 (FAIL) → `var(--rule)`
  7,93:1. Touch-Targets (`.ham-btn`/`.settings-btn`/`.font-ctrl button`/
  `#scroll-top-btn`/`.switch`) von 38x38/32x32/42x42/42x24 auf 44x44px
  angehoben — beim Toggle-Switch per unsichtbarem Tap-Padding um den
  unveränderten visuellen 42x24-Track. Alle 13 übrigen geprüften
  Kontrastkombinationen bereits PASS (teils 8-17:1 Puffer).
- **quality-management (echter Prozessverstoß gefunden, behoben):** Root-
  `_MAINTENANCE-MANIFEST.md` hatte für die gesamte heutige Session (31+
  Commits) keinen Eintrag — Wiederholungsmuster wie bei AERIS/Arcus/
  EvidenzKompass. Nachgeholt (Root-Commit `0747acc`, lokales Repo ohne
  Remote, kein Push nötig). Silo-Isolation, Vier-Augen-Kette und Demo-Gate-
  Doku wurden als sauber bestätigt.
- **Noch offen in der Agentenkette:** `product-acceptance` (ganzheitliche
  Schlussabnahme nach den heutigen strukturellen Änderungen).

## Nachtrag 2026-12-04 (2) — Zeitungsstil-Redesign umgesetzt + Update-Banner-Bug behoben
- René-Entscheidung aus dem Mockup-Vergleich: Variante A (mehrspaltiges
  Zeitungslayout), ohne Kacheln. Vollständig umgesetzt: Leitartikel mit
  Drop-Cap/Spaltenfluss, alle 9 Kategorien als Rubriken mit 2-Spalten-
  Artikel-Grid. Kein Inhalt verloren (summary/practice/source je Beitrag
  erhalten), Pro/Free-Gating ins neue Layout übernommen.
- **Echter Bug gefunden + behoben (René-Meldung „Aktualisierung poppt immer
  wieder auf"):** `APF_VERSION` war als Konstante hartkodiert im Script und
  verglich sich gegen das `<meta name="apf-version">`-Tag — seit meinem
  PWA-Update driftete der hartkodierte Wert vom Tag weg, der Update-Banner
  feuerte dadurch nach jedem Reload erneut. Fix: Version wird jetzt live aus
  dem Meta-Tag gelesen, keine zweite Quelle mehr.
- Live + lokal Playwright-verifiziert (0 Konsolenfehler außer dem bereits
  bekannten SSL/sw.js-Fehler durch das selbstsignierte Zertifikat).
- Commits `7b7daa5` (Redesign+Fix), vorher `9819ae0` (E-Mail-Korrektur auf
  pflegefaktencheck@gmail.com) — alle deployed.

## Nachtrag 2026-12-04 (3) — Schlagzeile des Tages (PNOG) + Sortierung nach Datum
- René-Direktive „Schlagzeile des Tages ... wäre ja aktuell das PNOG, sortiere
  alles nach Veröffentlichung und aktuellen Ständen, auch Vorbereitungsphasen
  zählen (noch nicht Gesetz)" — umgesetzt: `featured_*` zeigt jetzt den PNOG-
  Verfahrensstand (vorher QPR, QPR bleibt vollständig in „Recht & Qualität"
  erhalten). Neue `dateKeyOf()`/`latestDateKey()`-Parser lesen das
  „[Monat Jahr]"-Tag aus jedem Titel, Rubriken + Beiträge je Rubrik werden
  danach absteigend sortiert statt in fester Reihenfolge — PNOG (Dezember
  2026) steht dadurch automatisch vorn, auch weil es „nur" Verfahrensstand
  und kein geltendes Recht ist.
- Live + lokal Playwright-verifiziert. Commit `6ca4de8`, deployed.

## Nachtrag 2026-12-04 (4) — Echter Primärquellen-Crawler gebaut + deployed (René-Fund: Badge widersprach dem "täglich"-Versprechen)
- René-Fund: "STATISCHE AUSGABE"/"keine automatisierte Recherche" stand
  weiterhin da, obwohl das Pro-Modell "täglich aktualisiert" verspricht —
  echter Widerspruch, kein Missverständnis. Rückfrage ergab: René will den
  ECHTEN Crawler (nicht nur Text ändern).
- **`server/crawler.js`:** reines Hash-Diffing (cheerio + sha256, KEINE KI/
  Anthropic), prüft aktuell 1 Quelle (BMG-PNOG-Verfahrensseite), schreibt bei
  Änderung einen Eintrag in `pending-changes.json` zur manuellen Prüfung —
  generiert/schreibt NIE selbst Beitragstext. Vorbild:
  `yna-digital/server/scrapers/sgbxiHtml.js`, hier bewusst ohne SQLite/Mailer
  (nur 1 Quelle). End-to-end verifiziert: echter Baseline-Lauf + simulierter
  Änderungsfall (Alarm korrekt ausgelöst), danach sauberer Reset.
- **Deployed:** `npm install` (inkl. `cheerio`) in `/opt/apf-monitor-repo/
  server/`, systemd `apf-crawler.service`+`.timer` (täglich 04:30 UTC,
  `RandomizedDelaySec=300`), live getestet via `systemctl start` — Exit 0,
  Journal bestätigt korrekten Lauf.
- **Badge/Texte korrigiert:** "STATISCHE AUSGABE" → "TÄGLICH GEPRÜFT",
  Status-Bar/Sidebar/Datenschutz § 3 entsprechend präzisiert — "keine
  KI-Generierung" bleibt als Kernaussage erhalten (nur Primärquellen-Check
  ist jetzt automatisiert, Beitragstext weiterhin von Hand geschrieben).
- **Offen:** Crawler deckt bisher nur 1 Quelle ab (PNOG) — weitere Quellen
  (QPR/MD-Bund, BEEP-Gesetz, Pflegemindestlohn) könnten ergänzt werden,
  sobald eine stabile, für Hash-Diffing geeignete URL je Quelle verifiziert
  ist. Kein E-Mail-/Benachrichtigungsversand bei erkannter Änderung (bewusst
  nicht gebaut — kein SMTP vorhanden, Review erfolgt bisher nur durch
  manuelles Nachsehen in `pending-changes.json` auf dem Server). Kein
  Admin-UI für die Freigabe (anders als beim yna-digital-Vorbild).
- Commits `c512672` (Crawler), `b92e8a5` (Text-Korrektur) — beide deployed.

## Nachtrag 2026-12-04 (5) — Echte tägliche Recherche-Routine (Cloud-Agent) + Teaser-Inhalte + Pull-Timer
- René-Fund: Free-Teaser zeigte nur eine generische Sperr-Meldung statt echter
  Verhandlungsinhalte (Beispiel: "Verhinderungspflege wird gedeckelt und
  gestaffelt"). Behoben: neues `teaser`-Feld je `enacted:false`-Beitrag mit
  substanziellem, einfach formuliertem Inhalt zu den laufenden Verhandlungen;
  Pro bleibt für die vollständige Fachanalyse (Praxisimplikation+Quellen)
  reserviert. Zusätzlich neuer, für alle sichtbarer dritter PNOG-Beitrag
  "PNOG einfach erklärt" (Grundlagen-Erklärung, einfaches Leser-Niveau).
- René-Direktive "Aktualisierungen tgl kannst du als geplante Aufgabe machen,
  das du recherchierst und änderst" — **echte Cloud-Routine angelegt**
  (`RemoteTrigger`, nicht nur der Hash-Diff-Crawler): `trig_
  01XjhvcH1rNhCiGQ3bokXMRB` ("APF-Monitor PNOG Tagescheck"), täglich 07:00 UTC
  (08:00 Berlin), Environment "Default", Modell claude-sonnet-5-5, Repo
  `Renekrieg1401/APF`. Auftrag streng begrenzt: NUR die `pnog`-Kategorie,
  NUR bei echter primärquellen-belegter Änderung (neue Lesung/Durchgang/
  Verkündung), KEINE Erfindung von Fakten, KEIN Server-/SSH-Zugriff (pusht
  nur nach GitHub `main`). Verwaltung/Logs: https://claude.ai/code/routines/
  trig_01XjhvcH1rNhCiGQ3bokXMRB.
- **Architektur-Trennung (bewusst, Sicherheitsgrund):** Der Cloud-Agent
  bekommt NIEMALS den SSH-Key des vServers — er pusht nur nach GitHub.
  Live-Deployment übernimmt ein separater, rein serverseitiger systemd-Timer
  `apf-deploy-pull.timer` (täglich 07:30 UTC, `RandomizedDelaySec=300`,
  `ExecStart=/opt/apf-monitor-repo/deploy.sh`) — läuft nach dem Cloud-Check,
  zieht etwaige neue Commits und synct sie ins Webroot. Beide Timer
  (`apf-crawler.timer` 04:30 UTC, `apf-deploy-pull.timer` 07:30 UTC) manuell
  getestet, funktionieren.
- **Offen:** Erster echter Lauf der Cloud-Routine ist für 2026-12-05 ca.
  07:06 UTC terminiert — noch nicht beobachtet. Falls Push von der Cloud-
  Routine aus fehlschlägt (GitHub-App-Repo-Zugriff nicht freigegeben,
  analog historischem Präzedenzfall `care-reform-navigator`): René müsste
  dann unter github.com/settings/installations die "Claude"-App für das
  Repo `Renekrieg1401/APF` freigeben.

## Nachtrag 2026-12-04 (6) — Alle APF-relevanten Quellen verifiziert + Crawler/Routine erweitert (René-Direktive "Alles ... verifizieren")
- **Echter Fund bei der Teaser-Korrektur:** Free-Sperren zeigten nur eine
  generische Meldung statt echter Verhandlungsinhalte — behoben mit neuem
  `teaser`-Feld (z. B. Verhinderungspflege-Deckelung/Staffelung jetzt in
  Klartext sichtbar für alle), plus neuer dritter PNOG-Beitrag "PNOG einfach
  erklärt" (einfaches Leser-Niveau, für alle sichtbar).
- **Texte korrigiert (René-Fund: "stimmt überhaupt nicht"):** Badge/Sidebar/
  Datenschutz behaupteten weiterhin "keine KI-generierten Inhalte" — seit der
  Cloud-Recherche-Routine nicht mehr korrekt, da ein Claude-Agent bei
  erkannten Primärquellen-Änderungen jetzt tatsächlich den Beitragstext
  automatisiert umschreibt. Neue, ehrliche Formulierung: automatisiert, aber
  streng faktenbasiert/quellenbelegt, keine freie KI-Interpretation/Meinung.
- **Alle APF-relevanten Primärquellen recherchiert + verifiziert** (nicht nur
  PNOG): QPR Teil 1a/1b (MD-Bund, 2 PDFs, Stand 30.07.2026), BEEP-Gesetz (BMG,
  bestätigt in Kraft seit 01.01.2026, voller Verfahrensverlauf
  Referentenentwurf→Vermittlungsausschuss→Verkündung 29.12.2025 nachgelesen),
  7. PflegeArbbV/Pflegemindestlohn (gesetze-im-internet.de, Volltext). Dabei
  echter Inhalts-Fund: die zweite Pflegemindestlohn-Erhöhungsstufe zum
  01.07.2027 (16,95€/18,26€/21,58€) fehlte bisher komplett — jetzt ergänzt.
- **Crawler (`server/crawler.js`) auf 5 Quellen erweitert** (PNOG+BEEP+
  Pflegemindestlohn als HTML-Text-Hash, QPR 1a+1b als PDF-Binär-Hash, analog
  yna-digital-Vorbild) — lokal UND auf dem Server neu gebaselined, 0 Fehler.
- **Cloud-Recherche-Routine erweitert** (`trig_01XjhvcH1rNhCiGQ3bokXMRB`,
  jetzt "APF-Monitor Tagescheck (PNOG/BEEP/Mindestlohn/QPR)"): deckt jetzt
  alle 4 Themen in einem täglichen Lauf ab, streng pro Thema isoliert
  (eigene Quelle, eigene erlaubte Beiträge, ein gemeinsamer Commit falls
  mehrere Themen betroffen sind). `WebSearch` zum Tool-Zugriff ergänzt (für
  QPR, da PDF-Primärquellen vom Cloud-Agenten nicht zuverlässig textlich
  auswertbar sind).
- **Nicht ins automatisierte Monitoring aufgenommen (bewusst):** DNQP-
  Expertenstandards, AWMF-Leitlinien, WHO/Cochrane-Reviews — das sind
  klinische Fachstandards mit mehrjährigen Überarbeitungszyklen, kein
  laufendes Gesetzgebungsverfahren, daher kein täglicher Check-Mehrwert;
  bei Bedarf jederzeit nachrüstbar.

## Separat besprochen, noch nicht begonnen
René hat im Anschluss gefragt, wie die PWA ohne 30%-Store-Provision
monetarisiert werden kann, und danach direkt beauftragt, die PWA für
Google/Apple Store (natives Wrapping) + 3,75€-Monatsabo vorzubereiten. Das
steht in direktem Spannungsverhältnis zur gerade getroffenen Entscheidung
"statische Inhalte ohne Live-Aktualisierung" (Abo-Rechtfertigung bei
eingefrorenem Inhalt unklar) und zur ursprünglichen 30%-Vermeidungsfrage
(Store+IAP bedeutet in der Regel genau die Provision, die vermieden werden
sollte) — Rückfrage an René lief parallel zum Bugfix, Antwort/Entscheidung
steht zum Zeitpunkt dieses Handoffs noch aus.

## Automatisierter Tagescheck (Cloud-Routine) — 2026-12-12
- **PNOG:** BMG-Verfahrensseite (Stand 11.12.2026) nennt neu „Bundestag 2./3. Lesung: 11.12.2026"; Bundesrat-2.-Durchgang/Verkündung ohne Datum. Beitrag „PNOG: Bundestag …" (Titel/summary/source/teaser/date) aktualisiert, `enacted:false` unverändert. Budget-Beitrag nicht angefasst (kein Beleg für geänderte Beträge).
- BEEP: kein belegter Abschluss eines Umsetzungsvertrags gefunden — unverändert.
- Pflegemindestlohn: 7. PflegeArbbV (BGBl. 2026 I Nr. 58) unverändert, keine Nachfolgeverordnung — unverändert.
- QPR: neueste Fassung weiterhin 30.07.2026 — unverändert.

## Automatisierter Tagescheck (Cloud-Routine) — 2026-12-12 (Nachtrag, auf René-Rückfrage)
- **PNOG-Inhalt:** Bundestag-hib-Meldung vom 09.12.2026 (primär, vollständig gelesen): Gesundheitsausschuss billigte PNOG mit 39 Koalitions-Änderungen — „Erhalt der Verhinderungspflege", „Bestandsschutz für Pflegegrad 1 in Bezug auf den Entlastungsbetrag". In PNOG-Beitrag, Featured-Block, Anhörungs- und Budget-Beitrag ergänzt. **Bewusst NICHT übernommen** (nur Blogs/KI-Zusammenfassung, nicht wörtlich primär belegt): Abstimmung 305/269/1, Staffelbeträge Verhinderungspflege, 393 €/Quartal Entlastungsbetrag, Pflegebegleitung ab Juli 2028, Sozialraumbudget-Wegfall. Nachtragen, sobald Bundestag-Plenarprotokoll/Gesetzestext vorliegt.
- BEEP: BMG-Seite ohne Hinweis auf Umsetzungsverträge. Pflegemindestlohn/QPR: Zweitprüfung am 12.12. nicht möglich (gesetze-im-internet 503, aok.de/vdek.de nicht freigegeben); Erstprüfung am selben Tag ergab keine Änderung.

## Neue Rubrik „Digitalisierung" (`digital`) — 2026-12-12 (René-Auftrag, Cloud-Session)
- Neue Kategorie `digital` (Icon 💻, „TI · elektronische Abrechnung") mit 1 Beitrag: § 105 Abs. 3 SGB XI (elektronische Abrechnung, Pflicht knüpft an TI-Anbindung + Meldung an Pflegekasse + 3 Monate). Quelle: gesetze-im-internet.de, wörtlich gelesen 12.12.2026. Playwright: 0 Konsolenfehler.
- **Bewusst NICHT eingetragen (primär nicht belegt):** KIM-Pflicht ab 01.10.2027 / Übergang bis 30.09.2027 (nur AOK-Sekundärseite), TI-Pauschale, Sanktionen. § 106b SGB XI war nicht abrufbar (503), gkv-spitzenverband.de/gematik.de nicht freigegeben. Nachtragen, sobald Primärquellen erreichbar sind.

## Automatisierter Tagescheck (Cloud-Routine) — 2026-12-19
- **PNOG:** Erstlauf übersah den Bundesrat-Beschluss (BMG-Seite noch Stand 11.12.2026). Auf René-Hinweis nachrecherchiert: Bundesrat hat das PNOG am 18.12.2026 gebilligt, Vermittlungsausschuss nicht angerufen (AOK G+G-Update 18.12.2026, sekundär; Bundesrat.de 503; BMG-Seite noch ohne Eintrag). Beitrag "PNOG: Bundesrat billigt…" + Featured aktualisiert. `enacted` bleibt `false` (keine BGBl.-Verkündung belegt). Budget-Beträge unverändert (Endfassung nicht primärbelegt). TODO: BGBl.-Verkündung + Primärquelle nachziehen.
- BEEP, Pflegemindestlohn (7. PflegeArbbV unverändert), QPR (Fassung 30.07.2026 aktuell): keine Änderung.
- Nachzug 2026-12-19: Budget-Beitrag (Hinweis Stand 19.12.), Erklär-Beitrag und `stat_category` auf Bundesrat-Billigung 18.12.2026 angepasst; `enacted` weiter `false`.

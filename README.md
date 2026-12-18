# Tischzeit

Rezepte für Training und Alltag – mit Leicht-Versionen, Wochenplan, Einkaufsliste und Kochmodus.
Läuft als installierbare Web-App (PWA) unter https://tischzeit.github.io (GitHub Pages), komplett offline-fähig, ohne Konto und ohne Backend.
Alle persönlichen Daten liegen lokal im Browser (IndexedDB).

## Aufbau
- `index.html`, `styles.css`, `src/` – die App (Vanilla JS, keine Abhängigkeiten)
- `catalog.json` – Rezepte & Zutaten (wird erzeugt, nicht von Hand bearbeiten)
- `sw.js` – Service Worker für Offline-Betrieb (wird erzeugt)
- `tools/build_catalog.py` – Quelle für neue Rezepte, Leicht-Varianten und abweichende Kochschritte der Leicht-Version (`LIGHT_STEPS`), prüft Nährwerte
- `tools/build_sw.py` – schreibt `sw.js` mit neuer Cache-Version
- `tools/art.js` + `tools/illustrations.js` – alte gezeichnete Illustrationen (nicht mehr im Einsatz; überschreibt die Fotos, nicht ohne Rezept-ID starten)

## Änderungen veröffentlichen
```
python3 tools/build_catalog.py   # nach Rezeptänderungen
python3 tools/build_sw.py        # immer zuletzt, damit Geräte das Update laden
```

## Regeln für Rezepte
- Höchstens 12 Zutaten, in beiden Versionen.
- Neue Hauptgerichte dauern höchstens 35 Minuten (die meisten 30), mit einer Pfanne oder einem Topf. Der Build meldet längere.
- Leicht-Version: höchstens 90 % der kcal, Protein nicht niedriger, höchstens 75 % der Kohlenhydrate. Der Build meldet Verstöße.
- Leicht-Versionen sparen an Menge und Beilagen, nie an der Soße, und nutzen keine fettreduzierten Ersatzprodukte.
- Weicht ein Kochschritt in der Leicht-Version ab, gehört er in `LIGHT_STEPS`. Angaben in ml und g im Text rechnet die App auf die Portionen um.

## Design
Beige als Grund, Weinrot als Kopfbereich und Akzent („Tischdecke“), Salbei für Leicht-Versionen, Aprikose für eigene Versionen. Überschriften in Young Serif, Text in Inter. Alle Farben stehen als Variablen oben in `styles.css`, hell und dunkel, Textkontrast mindestens 4,5:1.

## Ausgeblendete Rezepte
`state.hidden` enthält die IDs. Sie fehlen in Übersicht, Suche, Vorschlägen, Zufallsidee und Wochenauswahl. Favorit, eigene Version und Kochverlauf bleiben gespeichert. Wiederherstellen in den Einstellungen.

## Eigene Versionen
Jedes Rezept lässt sich in der App anpassen (Mengen ändern, Zutaten weglassen oder ergänzen), getrennt für Normal- und Leicht-Version.
Gespeichert wird nur lokal (`state.custom`, im Backup enthalten); der Katalog bleibt unverändert. Zutaten tragen dafür `kind` (meat/fish/animal), damit vegetarisch/vegan auch für eigene Versionen stimmt.

## Bilder
Alle Rezeptbilder sind KI-generierte Fotos (Gemini) im selben Stil: von oben, Leinen hellgrau, mattweißes Steingut, weiches Licht von links oben. Neues Rezept → Bild mit dem Stil-Baustein generieren, quadratisch auf 720×720 WebP (Qualität 82) als `assets/food-NN.webp` speichern, danach `tools/build_catalog.py` und `tools/build_sw.py`.

Fehlt das Foto zu einem Rezept, setzt der Build automatisch `assets/platzhalter.svg` ein.

## Warum eine eigene Organisation?
Auf `kodade-ui.github.io` liegt bereits Spielraum. Chrome auf Android hat Tischzeit dort als „bereits installiert“ gemeldet und die Installation verweigert, obwohl keine Tischzeit-App existierte. Mit eigener Domain gibt es keine Kollision, und die lokalen Daten beider Apps sind getrennt.

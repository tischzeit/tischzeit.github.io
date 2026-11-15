# Tischzeit

Rezepte für Training und Alltag – mit Leicht-Versionen, Wochenplan, Einkaufsliste und Kochmodus.
Läuft als installierbare Web-App (PWA) unter https://tischzeit.github.io (GitHub Pages), komplett offline-fähig, ohne Konto und ohne Backend.
Alle persönlichen Daten liegen lokal im Browser (IndexedDB).

## Aufbau
- `index.html`, `styles.css`, `src/` – die App (Vanilla JS, keine Abhängigkeiten)
- `catalog.json` – Rezepte & Zutaten (wird erzeugt, nicht von Hand bearbeiten)
- `sw.js` – Service Worker für Offline-Betrieb (wird erzeugt)
- `tools/build_catalog.py` – Quelle für neue Rezepte und Leicht-Varianten, prüft Nährwerte
- `tools/build_sw.py` – schreibt `sw.js` mit neuer Cache-Version
- `tools/art.js` + `tools/illustrations.js` – alte gezeichnete Illustrationen (nicht mehr im Einsatz; überschreibt die Fotos, nicht ohne Rezept-ID starten)

## Änderungen veröffentlichen
```
python3 tools/build_catalog.py   # nach Rezeptänderungen
python3 tools/build_sw.py        # immer zuletzt, damit Geräte das Update laden
```

## Eigene Versionen
Jedes Rezept lässt sich in der App anpassen (Mengen ändern, Zutaten weglassen oder ergänzen), getrennt für Normal- und Leicht-Version.
Gespeichert wird nur lokal (`state.custom`, im Backup enthalten); der Katalog bleibt unverändert. Zutaten tragen dafür `kind` (meat/fish/animal), damit vegetarisch/vegan auch für eigene Versionen stimmt.

## Bilder
Alle Rezeptbilder sind KI-generierte Fotos (Gemini) im selben Stil: von oben, Leinen hellgrau, mattweißes Steingut, weiches Licht von links oben. Neues Rezept → Bild mit dem Stil-Baustein generieren, quadratisch auf 720×720 WebP (Qualität 82) als `assets/food-NN.webp` speichern, danach `tools/build_sw.py`.

## Warum eine eigene Organisation?
Auf `kodade-ui.github.io` liegt bereits Spielraum. Chrome auf Android hat Tischzeit dort als „bereits installiert“ gemeldet und die Installation verweigert, obwohl keine Tischzeit-App existierte. Mit eigener Domain gibt es keine Kollision, und die lokalen Daten beider Apps sind getrennt.

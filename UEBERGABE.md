# Übergabe: Tischzeit
Stand: 18.12.2026, Version 3.0.1

## Ziel
Rezept-App zum Vorkochen mit Leicht-Versionen, Wochenplan, Einkaufsliste und Kochmodus. Läuft als installierte Web-App am Android-Handy.

## Erledigt
- Design „Weinrote Tischdecke“: Beige als Grund, Weinrot als Kopfbereich und Akzent, hell und dunkel
- 36 Rezepte. Neu: Butter Chicken (35 Min), Paprika-Hack-Reispfanne, Schneller Linseneintopf, Kartoffel-Spinat-Frittata, Marokkanische Hähnchenpfanne (je 30 Min, eine Pfanne oder ein Topf)
- Rezepte ausblenden (Augen-Symbol im Rezept), wiederherstellen in den Einstellungen
- Eigene Kochschritte für Leicht-Versionen, Mengen im Text rechnen mit den Portionen mit
- Suche mit Umlauten, Synonymen und Tippfehlern; Zurück behält Scrollposition und Auswahl; Timer übersteht Neuladen

## Entscheidungen und Konventionen
- Rezepte nur in `tools/build_catalog.py` ändern, Regeln siehe README
- Tempo: Hauptgerichte dauern höchstens 30 Minuten (Ausnahmen nur mit wenig Handarbeit), kein Ofen-Vorheizen, kein langes Schmoren. Die IDs `gefuellte-paprika`, `ofen-frittata`, `haehnchen-tajine` stammen aus der ersten, zu langen Fassung und bleiben, damit Favoriten und Wochenplan gültig sind
- Reihenfolge nach Änderungen: `build_catalog.py`, dann `build_sw.py`, vor dem Push Skill release-check
- `tools/illustrations.js` nicht ausführen, es überschreibt die Fotos
- Neue Felder im gespeicherten Zustand immer in `fresh()` und `normalize()` in `src/core.js` ergänzen, sonst gehen sie beim Start verloren
- „Rückgängig“ stellt den ganzen Stand wieder her und verfällt deshalb bei der nächsten Änderung
- `NEW_SINCE` in `src/core.js` bestimmt, was als „Neu“ gilt

## Offen
- Fotos 33–37 fehlen, bis dahin Platzhalter
- Entscheidung: Einige ältere Leicht-Versionen sparen an der Soße (Kokos-Tofu, Erdnuss-Nudeln, Pesto-Orzo, Knoblauch-Pasta). Das Dal nutzt Light-Kokosmilch, auch normal
- Ideen ohne Entscheidung: Resteverwaltung, Gerichte auf Wochentage legen, Notizen nach dem Kochen, mehrere Timer, Backup-Erinnerung, Packungsgrößen im Einkauf, Wochenplan aus dem Lauf-Cockpit

## Nächster Schritt
Die fünf Fotos quadratisch auf 720×720 WebP (Qualität 82) als `assets/food-33.webp` bis `food-37.webp` ablegen (33 Butter Chicken, 34 Paprika-Hack-Reispfanne, 35 Linseneintopf, 36 Kartoffel-Spinat-Frittata, 37 Marokkanische Hähnchenpfanne), dann `build_catalog.py` und `build_sw.py` ausführen und pushen.

## Relevante Dateien
- `src/app.js` Oberfläche, `src/core.js` Logik und Datenformat, `styles.css` Farben oben
- `tools/build_catalog.py` Rezepte, `assets/platzhalter.svg` Platzhalter

#!/usr/bin/env python3
"""Erzeugt catalog.json aus catalog_v1.json + Erweiterungen.

Aufruf:  python3 tools/build_catalog.py
Prüft dabei die Nährwerte aller Normal- und Leicht-Varianten.
"""
import json, copy, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = json.loads((ROOT / 'tools' / 'catalog_v1.json').read_text())
foods = src['foods']
recipes = src['recipes']

# ---------------------------------------------------------------- neue Zutaten
def food(id, name, cat, unit, gpu, kcal, p, c, f):
    foods[id] = {'id': id, 'name': name, 'category': cat, 'unit': unit, 'gramsPerUnit': gpu,
                 'per100g': {'kcal': kcal, 'protein': p, 'carbs': c, 'fat': f}}

food('coconutlight', 'Kokosmilch light', 'Trockenwaren', 'ml', 1, 75, 0.7, 1.5, 7)
food('lentilpasta', 'Linsennudeln (trocken)', 'Trockenwaren', 'g', 1, 340, 25, 47, 2)
food('fetalight', 'Feta light', 'Kühlregal', 'g', 1, 170, 18, 1, 10.5)
food('cottage', 'Körniger Frischkäse', 'Kühlregal', 'g', 1, 95, 12.5, 2.5, 4.3)
food('beeflean', 'Rinderhack mager (5 %)', 'Fleisch / Protein', 'g', 1, 125, 21, 0, 4.5)
food('beefstrips', 'Rinderhüftsteak', 'Fleisch / Protein', 'g', 1, 115, 22, 0, 3)
food('greenbeans', 'Grüne Bohnen (TK)', 'Obst & Gemüse', 'g', 1, 31, 1.8, 5, 0.2)
food('ginger', 'Ingwer', 'Obst & Gemüse', 'g', 1, 80, 1.8, 15, 0.8)
food('berries', 'Beeren (TK)', 'Obst & Gemüse', 'g', 1, 45, 1, 8, 0.4)
food('chia', 'Chiasamen', 'Trockenwaren', 'g', 1, 490, 17, 8, 31)

food('peas', 'Erbsen (TK)', 'Obst & Gemüse', 'g', 1, 77, 5.2, 13.5, 0.4)
food('scallion', 'Frühlingszwiebeln', 'Obst & Gemüse', 'Bund', 100, 30, 1.8, 5, 0.3)
food('creamlight', 'Frischkäse light', 'Kühlregal', 'g', 1, 125, 8, 4, 8.5)
food('parmesan', 'Parmesan', 'Kühlregal', 'g', 1, 390, 33, 0, 28)
food('bakingpowder', 'Backpulver', 'Gewürze', 'g', 1, 100, 0, 25, 0)
food('cream', 'Sahne (30 %)', 'Kühlregal', 'ml', 1, 292, 2.4, 3.2, 30)
food('stock', 'Hühner- oder Gemüsebrühe', 'Trockenwaren', 'ml', 1, 4, 0.3, 0.4, 0.2)
food('panko', 'Panko', 'Trockenwaren', 'g', 1, 360, 11, 75, 3)
food('butter', 'Butter', 'Kühlregal', 'g', 1, 741, 0.7, 0.6, 83)

# Dezember 2026 – Werte von Packungsangaben bzw. Nährwerttabellen
food('smokedtofu', 'Räuchertofu', 'Kühlregal', 'g', 1, 170, 19, 2.8, 9)                          # Taifun Räuchertofu Klassik
food('lentilsbrown', 'Tellerlinsen (trocken)', 'Trockenwaren', 'g', 1, 325, 24, 46, 1.6)         # Mittel Palatina, Wurzener, Müller's Mühle; bleibt für eigene Versionen und Zutatenwahl
food('lentilcan', 'Tellerlinsen (Dose, abgetropft)', 'Trockenwaren', 'g', 1, 92, 7.5, 13.5, 0.4)  # REWE Bio braune Linsen, Abtropfgewicht
food('apricot', 'Getrocknete Aprikosen', 'Trockenwaren', 'g', 1, 240, 3, 55, 0.4)                # Mittel Rapunzel, Markttag, USDA
food('leek', 'Lauch', 'Obst & Gemüse', 'g', 1, 25, 2.2, 3.2, 0.3)                                # Apotheken Umschau
food('cauliflower', 'Blumenkohl', 'Obst & Gemüse', 'g', 1, 25, 1.9, 3, 0.3)                      # USDA, ohne Ballaststoffe
food('garammasala', 'Garam Masala', 'Gewürze', 'g', 1, 347, 9.8, 43, 9.9)                        # Fuchs
food('vegstock', 'Gemüsebrühe', 'Trockenwaren', 'ml', 1, 4, 0.3, 0.4, 0.2)
food('mustard', 'Mittelscharfer Senf', 'Kühlregal', 'g', 1, 105, 6, 6, 6)
food('vinegar', 'Weißweinessig', 'Gewürze', 'ml', 1, 20, 0, 0.6, 0)

MEAT = {'chicken', 'beef', 'beeflean', 'beefstrips', 'guanciale'}
FISH = {'salmon'}
ANIMAL = {'egg', 'feta', 'fetalight', 'quark', 'yogurt', 'skyr', 'milk', 'pecorino', 'honey', 'cottage',
          'pesto', 'gnocchi', 'creamlight', 'parmesan', 'cream', 'butter'} | MEAT | FISH
# Für eigene Versionen in der App: daraus wird vegetarisch/vegan/mit Fleisch neu bestimmt
for fid, f in foods.items():
    f.pop('kind', None)
    if fid in MEAT: f['kind'] = 'meat'
    elif fid in FISH: f['kind'] = 'fish'
    elif fid in ANIMAL: f['kind'] = 'animal'

# ---------------------------------------------------------------- neue Rezepte
def ing(*items):
    return [{'foodId': f, 'quantity': float(q), 'unit': u} for f, q, u in items]

NEW = [
    dict(id='gyros-pfanne', title='Gyros-Pfanne mit Skyr-Tzatziki',
         description='Würziges Hähnchen-Gyros, Paprika, Reis und ein kühles Tzatziki.',
         diet='fleisch', totalMinutes=25, activeMinutes=20, mealPrep=True,
         tags=['kraft', 'lauf', 'comfort', 'prep', 'protein'],
         ingredients=ing(('chicken', 350, 'g'), ('rice', 140, 'g'), ('pepper', 1, 'Stück'), ('onion', 1, 'Stück'),
                         ('skyr', 200, 'g'), ('cucumber', 150, 'g'), ('garlic', 2, 'Zehe'), ('oil', 10, 'ml'),
                         ('paprika', 4, 'g'), ('herbs', 3, 'g'), ('salt', 2, 'g')),
         steps=['Reis nach Packungsangabe garen. Hähnchen in dünne Streifen schneiden und mit Paprikapulver, Kräutern, Salz und der Hälfte des Öls mischen.',
                'Paprika und Zwiebel in Streifen schneiden. Gurke grob raspeln, kräftig ausdrücken und mit Skyr, einer gepressten Knoblauchzehe und etwas Salz verrühren.',
                'Hähnchen in einer heißen Pfanne 6–8 Minuten scharf anbraten, bis es vollständig durchgegart ist. Herausnehmen.',
                'Gemüse und restlichen Knoblauch im übrigen Öl 4 Minuten braten. Hähnchen zurückgeben und mit Reis und Tzatziki servieren.'],
         why='Hähnchen und Skyr bringen zusammen viel Protein bei moderatem Fett. Der Reis liefert die Kohlenhydrate für Trainingstage.',
         tip='Gurke für das Tzatziki gut ausdrücken, sonst wird es wässrig. Fürs Büro Tzatziki separat einpacken.',
         image='assets/food-21.webp'),
    dict(id='beef-brokkoli', title='Beef & Brokkoli',
         description='Zarte Rindfleischstreifen in Soja-Ingwer-Glasur mit viel Brokkoli.',
         diet='fleisch', totalMinutes=25, activeMinutes=20, mealPrep=True,
         tags=['kraft', 'lauf', 'comfort', 'prep', 'protein', 'carbs'],
         ingredients=ing(('beefstrips', 300, 'g'), ('rice', 150, 'g'), ('broccoli', 400, 'g'), ('soy', 30, 'ml'),
                         ('honey', 10, 'g'), ('ginger', 10, 'g'), ('garlic', 2, 'Zehe'), ('oil', 10, 'ml'), ('sesame', 5, 'g')),
         steps=['Reis nach Packungsangabe garen. Rindfleisch quer zur Faser in dünne Streifen schneiden, Brokkoli in kleine Röschen teilen.',
                'Sojasauce, Honig, geriebenen Ingwer, gehackten Knoblauch und 60 ml Wasser verrühren.',
                'Fleisch im heißen Öl in zwei Portionen je 1–2 Minuten scharf anbraten und herausnehmen.',
                'Brokkoli mit 50 ml Wasser zugedeckt 4 Minuten garen. Sauce und Fleisch zugeben, 1 Minute einkochen. Mit Sesam auf Reis servieren.'],
         why='Mageres Rindfleisch liefert Protein plus Eisen, Zink und B12. Viel Brokkoli macht satt, der Reis füllt die Speicher.',
         tip='Fleisch 15 Minuten anfrieren lassen, dann lässt es sich hauchdünn schneiden. Nicht zu viel auf einmal in die Pfanne, sonst kocht es statt zu braten.',
         image='assets/food-22.webp'),
    dict(id='ofenlachs', title='Ofenlachs mit Zitronenkartoffeln',
         description='Lachs, Kartoffeln und grüne Bohnen von einem Blech, mit frischer Zitrone.',
         diet='lachs', totalMinutes=35, activeMinutes=10, mealPrep=False,
         tags=['kraft', 'lauf', 'recovery', 'schnell', 'protein'],
         ingredients=ing(('salmon', 300, 'g'), ('potato', 500, 'g'), ('greenbeans', 300, 'g'), ('lemon', 1, 'Stück'),
                         ('oil', 15, 'ml'), ('herbs', 3, 'g'), ('garlic', 2, 'Zehe'), ('salt', 2, 'g'), ('blackpepper', 1, 'g')),
         steps=['Ofen auf 220 °C Ober-/Unterhitze vorheizen. Kartoffeln in 2 cm große Stücke schneiden, mit der Hälfte des Öls, Kräutern und Salz mischen und 15 Minuten backen.',
                'Bohnen und angedrückten Knoblauch mit dem restlichen Öl zu den Kartoffeln geben. Lachs salzen und pfeffern und dazwischen legen.',
                'Alles weitere 12–15 Minuten backen, bis der Lachs gerade durch ist und sich in Lamellen teilen lässt.',
                'Mit Zitronensaft beträufeln und sofort servieren.'],
         why='Lachs liefert Protein und Omega-3-Fettsäuren, Kartoffeln gut verträgliche Kohlenhydrate. Ein Blech, kaum Arbeit.',
         tip='TK-Bohnen direkt gefroren verwenden. Wer Lachs mild mag, nimmt Filet ohne Haut und gibt reichlich Zitrone dazu.',
         image='assets/food-23.webp'),
    dict(id='linsen-dal', title='Rotes Linsen-Dal mit Spinat',
         description='Cremiges Dal mit Kokos und Tomate, mild gewürzt, komplett pflanzlich.',
         diet='vegetarisch', totalMinutes=30, activeMinutes=10, mealPrep=True,
         tags=['lauf', 'recovery', 'comfort', 'prep', 'schnell', 'protein', 'carbs'],
         ingredients=ing(('lentils', 160, 'g'), ('rice', 100, 'g'), ('tomatocan', 400, 'g'), ('coconutlight', 200, 'ml'),
                         ('spinach', 150, 'g'), ('onion', 1, 'Stück'), ('garlic', 2, 'Zehe'), ('oil', 10, 'ml'),
                         ('curry', 8, 'g'), ('salt', 2, 'g')),
         steps=['Reis nach Packungsangabe garen. Zwiebel und Knoblauch fein hacken, Linsen abspülen.',
                'Zwiebel im Öl 3 Minuten anschwitzen, Knoblauch und Curry 1 Minute mitrösten.',
                'Linsen, Tomaten, Kokosmilch und 300 ml Wasser zugeben. 15–18 Minuten köcheln, bis die Linsen zerfallen. Gelegentlich umrühren.',
                'Spinat unterrühren und zusammenfallen lassen. Salzen und mit Reis servieren.'],
         why='Rote Linsen liefern Protein und Ballaststoffe, Reis ergänzt das Aminosäureprofil. Light-Kokosmilch hält das Fett im Rahmen.',
         tip='Ein Spritzer Zitrone zum Schluss macht das Dal frischer. Hält sich gekühlt 3 Tage und lässt sich gut einfrieren.',
         image='assets/food-24.webp'),
    dict(id='overnight-oats', title='Protein-Overnight-Oats',
         description='Abends in zwei Minuten angerührt, morgens fertig. Mit Beeren und Skyr.',
         diet='vegetarisch', meal='fruehstueck', totalMinutes=5, activeMinutes=5, mealPrep=True,
         tags=['vor', 'leicht', 'schnell', 'prep', 'protein'],
         ingredients=ing(('oats', 100, 'g'), ('skyr', 350, 'g'), ('milk', 200, 'ml'), ('berries', 200, 'g'),
                         ('chia', 20, 'g'), ('honey', 10, 'g'), ('cinnamon', 2, 'g')),
         steps=['Haferflocken, Chiasamen, Zimt, Milch und die Hälfte des Skyrs in zwei Gläsern verrühren.',
                'Beeren daraufgeben (gefroren ist ideal, sie tauen über Nacht auf).',
                'Abgedeckt mindestens 6 Stunden oder über Nacht in den Kühlschrank stellen.',
                'Morgens den restlichen Skyr und Honig daraufgeben. Bei Bedarf mit etwas Milch lockern.'],
         why='Hafer und Beeren liefern Kohlenhydrate, Skyr macht es mit über 30 g Protein pro Glas zu einem echten Frühstück.',
         tip='Gleich drei, vier Gläser ansetzen, sie halten 3 Tage. Vor einem frühen Lauf lieber eine halbe Portion.',
         image='assets/food-25.webp'),
    dict(id='huettenkaese-ruehrei', title='Cremiges Rührei mit Hüttenkäse',
         description='Rührei mit körnigem Frischkäse, Spinat und Tomaten auf Röstbrot.',
         diet='vegetarisch', totalMinutes=15, activeMinutes=15, mealPrep=False,
         tags=['kraft', 'recovery', 'schnell', 'protein'],
         ingredients=ing(('egg', 4, 'Stück'), ('cottage', 200, 'g'), ('spinach', 100, 'g'), ('tomato', 200, 'g'),
                         ('bread', 120, 'g'), ('oil', 5, 'ml'), ('salt', 1, 'g'), ('blackpepper', 1, 'g')),
         steps=['Brot rösten. Tomaten in Scheiben schneiden, salzen.',
                'Eier mit Hüttenkäse, Salz und Pfeffer verquirlen.',
                'Spinat im Öl 1 Minute zusammenfallen lassen. Eimasse zugeben und bei kleiner Hitze 3–4 Minuten langsam stocken lassen, dabei sanft schieben.',
                'Auf dem Brot mit den Tomaten anrichten.'],
         why='Eier, Hüttenkäse und Brot bringen zusammen rund 34 g Protein pro Teller, und das in 15 Minuten.',
         tip='Kleine Hitze ist der ganze Trick: So bleibt das Rührei cremig und der Hüttenkäse schmilzt nur an.',
         image='assets/food-26.webp'),
]
for r in NEW:
    r.setdefault('difficulty', 'Einfach')
    r.setdefault('baseServings', 2)
    r['addedAt'] = '2026-11-01'
recipes.extend(NEW)

# ---------------------------------------------------------------- Rezepte November 2026
NEW2 = [
    dict(id='protein-pancakes', title='Protein-Pancakes mit warmen Beeren',
         description='Fluffige Haferflocken-Pancakes ohne Mehl, dazu Skyr und warme Beeren.',
         diet='vegetarisch', meal='fruehstueck', totalMinutes=20, activeMinutes=15, mealPrep=False,
         tags=['vor', 'kraft', 'recovery', 'schnell', 'protein'],
         ingredients=ing(('oats', 100, 'g'), ('egg', 3, 'Stück'), ('skyr', 250, 'g'), ('banana', 120, 'g'),
                         ('berries', 200, 'g'), ('bakingpowder', 5, 'g'), ('cinnamon', 2, 'g'), ('oil', 5, 'ml')),
         steps=['Haferflocken, Banane, Eier, 100 g vom Skyr, Backpulver und Zimt im Mixer oder mit dem Pürierstab zu einem glatten Teig verarbeiten. 5 Minuten quellen lassen.',
                'Beeren in einem kleinen Topf bei mittlerer Hitze 4–5 Minuten erwärmen, bis sie Saft ziehen.',
                'Pfanne mit wenig Öl auf mittlere Hitze bringen. Pro Pancake 2 EL Teig hineingeben, 2 Minuten backen, bis sich Bläschen zeigen, wenden und 1 Minute fertig backen.',
                'Pancakes stapeln, restlichen Skyr und die warmen Beeren darauf verteilen.'],
         why='Haferflocken und Banane liefern Kohlenhydrate, Eier und Skyr den Großteil der rund 33 g Protein pro Portion, ganz ohne Proteinpulver.',
         tip='Mittlere Hitze ist entscheidend: Zu heiß, und die Pancakes sind außen dunkel, innen roh. Reste halten gekühlt 2 Tage und lassen sich toasten.',
         image='assets/food-27.webp'),
    dict(id='fruehstueckswrap', title='Frühstückswrap mit Rührei',
         description='Cremiges Rührei mit Hüttenkäse und Spinat, gerollt in eine warme Tortilla.',
         diet='vegetarisch', meal='fruehstueck', totalMinutes=15, activeMinutes=15, mealPrep=False,
         tags=['kraft', 'recovery', 'schnell', 'protein'],
         ingredients=ing(('wrap', 2, 'Stück'), ('egg', 4, 'Stück'), ('cottage', 200, 'g'), ('spinach', 100, 'g'),
                         ('tomato', 150, 'g'), ('oil', 5, 'ml'), ('salt', 1, 'g'), ('blackpepper', 1, 'g')),
         steps=['Tomaten würfeln und leicht salzen. Eier mit der Hälfte des Hüttenkäses, Salz und Pfeffer verquirlen.',
                'Spinat im Öl 1 Minute zusammenfallen lassen. Eimasse zugeben und bei kleiner Hitze 3–4 Minuten cremig stocken lassen.',
                'Tortillas in einer trockenen Pfanne je 30 Sekunden pro Seite erwärmen.',
                'Rührei, Tomaten und restlichen Hüttenkäse auf die Tortillas geben, Seiten einschlagen und aufrollen.'],
         why='Eier und Hüttenkäse liefern den Großteil der rund 34 g Protein, die Tortilla die Kohlenhydrate für den Vormittag.',
         tip='Zum Mitnehmen den Wrap fest in Backpapier wickeln – dann hält er und bleibt warm.',
         image='assets/food-28.webp'),
    dict(id='asia-hack-pfanne', title='Asia-Hackpfanne mit grünen Bohnen',
         description='Krümelig gebratenes Rinderhack mit Ingwer, Knoblauch und knackigen Bohnen auf Reis.',
         diet='fleisch', totalMinutes=20, activeMinutes=15, mealPrep=True,
         tags=['kraft', 'lauf', 'prep', 'schnell', 'protein', 'carbs'],
         ingredients=ing(('beeflean', 400, 'g'), ('rice', 140, 'g'), ('greenbeans', 400, 'g'), ('soy', 30, 'ml'),
                         ('ginger', 10, 'g'), ('garlic', 2, 'Zehe'), ('scallion', 1, 'Bund'), ('oil', 10, 'ml'), ('sesame', 5, 'g')),
         steps=['Reis nach Packungsangabe garen. Ingwer und Knoblauch fein hacken, Frühlingszwiebeln in Ringe schneiden.',
                'Hack im heißen Öl 5–6 Minuten scharf und krümelig braten, bis es Farbe hat.',
                'Bohnen, Ingwer, Knoblauch und das Weiße der Frühlingszwiebeln zugeben und 5 Minuten mitbraten.',
                'Mit Sojasauce ablöschen, 1 Minute einkochen. Mit Frühlingszwiebelgrün und Sesam auf Reis servieren.'],
         why='Mageres Rinderhack bringt viel Protein bei wenig Fett, dazu Eisen und B12. Die Bohnen machen satt, der Reis füllt die Speicher.',
         tip='Das Hack nicht zu früh wenden – erst wenn es unten braun ist, entsteht der Geschmack. TK-Bohnen direkt gefroren in die Pfanne.',
         image='assets/food-29.webp'),
    dict(id='knoblauch-haehnchen-pasta', title='Knoblauch-Hähnchen-Pasta mit Pilzen',
         description='Breite Bandnudeln in kräftiger Knoblauch-Pilz-Rahmsauce, darauf scharf gebratenes Hähnchen und knusprige Brösel.',
         diet='fleisch', totalMinutes=30, activeMinutes=25, mealPrep=False,
         tags=['kraft', 'lauf', 'comfort', 'protein'],
         ingredients=ing(('pasta', 160, 'g'), ('chicken', 350, 'g'), ('mushroom', 300, 'g'), ('garlic', 4, 'Zehe'),
                         ('cream', 80, 'ml'), ('stock', 150, 'ml'), ('parmesan', 25, 'g'), ('panko', 25, 'g'),
                         ('oil', 20, 'ml'), ('herbs', 2, 'g'), ('salt', 2, 'g'), ('blackpepper', 1, 'g')),
         steps=['Hähnchen trocken tupfen, waagerecht halbieren, damit es gleichmäßig dünn ist, und mit Salz, Pfeffer und der Hälfte der Kräuter würzen. Knoblauch fein hacken, Pilze in Scheiben schneiden.',
                'Panko mit einem kleinen Schuss vom Öl und einer Prise Salz in der Pfanne 2–3 Minuten goldbraun rösten. Herausnehmen.',
                'Restliches Öl stark erhitzen, Hähnchen hineinlegen und 4–5 Minuten nicht bewegen, bis es unten tief goldbraun ist. Wenden, 3–4 Minuten fertig braten, herausnehmen und ruhen lassen.',
                'Pasta in Salzwasser 1 Minute kürzer als angegeben garen, 150 ml Kochwasser abnehmen.',
                'Pilze im Bratfett ohne Rühren 4 Minuten scharf anbraten, dann Knoblauch und restliche Kräuter 1 Minute mitschwenken. Mit Brühe ablöschen, Sahne zugeben und 3 Minuten einkochen.',
                'Pasta, Parmesan und einen Schuss Kochwasser untermischen, bis die Sauce glänzt. Hähnchen in Streifen schneiden, auf die Pasta legen und mit den Bröseln bestreuen.'],
         why='Hähnchen und Parmesan bringen rund 45 g Protein pro Portion. Der Geschmack kommt aus scharf gebratenen Pilzen und Knoblauch, deshalb reicht wenig Sahne.',
         tip='Die Pfanne muss richtig heiß sein, und die Pilze brauchen Platz: zu viele auf einmal, und sie kochen im eigenen Saft statt zu bräunen. Wer Hähnchenbrust mit Haut bekommt, brät sie auf der Hautseite zuerst. Idee: mush.kitchen.',
         image='assets/food-32.webp'),
    dict(id='gebratener-reis', title='Gebratener Reis mit Ei und Tofu',
         description='Reis vom Vortag, scharf gebraten mit Erbsen, Karotte, Rührei und Tofu.',
         diet='vegetarisch', totalMinutes=20, activeMinutes=15, mealPrep=True,
         tags=['lauf', 'comfort', 'prep', 'schnell', 'protein', 'carbs'],
         ingredients=ing(('rice', 160, 'g'), ('egg', 4, 'Stück'), ('tofu', 200, 'g'), ('peas', 200, 'g'),
                         ('carrot', 150, 'g'), ('scallion', 1, 'Bund'), ('soy', 30, 'ml'), ('oil', 15, 'ml')),
         steps=['Den Reis am besten schon am Vortag garen und kalt stellen. Tofu zerbröseln, Karotte fein würfeln, Frühlingszwiebeln in Ringe schneiden.',
                'Tofu in der Hälfte des Öls 5 Minuten knusprig braten. Karotte, Erbsen und das Weiße der Frühlingszwiebeln 3 Minuten mitbraten.',
                'Alles an den Rand schieben, Eier in die Mitte geben, kurz stocken lassen und grob zerteilen.',
                'Restliches Öl und den Reis zugeben, 4 Minuten unter Wenden scharf braten. Mit Sojasauce würzen, Frühlingszwiebelgrün darüber.'],
         why='Ei und Tofu bringen zusammen rund 30 g Protein pro Portion, der Reis liefert die Kohlenhydrate. Ideal, um Reste zu verwerten.',
         tip='Frisch gekochter Reis klebt – kalter Reis vom Vortag wird locker und röstig. Die Pfanne richtig heiß werden lassen.',
         image='assets/food-31.webp'),
]
for r in NEW2:
    r.setdefault('difficulty', 'Einfach')
    r.setdefault('baseServings', 2)
    r['addedAt'] = '2026-11-06'
recipes.extend(NEW2)

# ---------------------------------------------------------------- Rezepte Dezember 2026 (zum Vorkochen)
NEW3 = [
    dict(id='butter-chicken', title='Butter Chicken mit Reis',
         description='Zartes Hähnchen in samtiger Tomaten-Butter-Sauce, warm gewürzt und mild.',
         diet='fleisch', totalMinutes=35, activeMinutes=25, mealPrep=True,
         tags=['kraft', 'lauf', 'comfort', 'prep', 'protein', 'carbs'],
         ingredients=ing(('chicken', 350, 'g'), ('rice', 160, 'g'), ('tomatocan', 400, 'g'), ('yogurt', 100, 'g'),
                         ('cream', 80, 'ml'), ('butter', 15, 'g'), ('onion', 1, 'Stück'), ('garlic', 2, 'Zehe'),
                         ('ginger', 10, 'g'), ('garammasala', 8, 'g'), ('salt', 3, 'g')),
         steps=['Hähnchen in mundgerechte Stücke schneiden und mit Joghurt, der Hälfte des Garam Masala und der Hälfte des Salzes mischen. Reis nach Packungsangabe garen.',
                'Zwiebel, Knoblauch und Ingwer fein hacken. Die Hälfte der Butter in einer großen Pfanne erhitzen, das Hähnchen darin 5–6 Minuten kräftig anbraten und herausnehmen.',
                'Restliche Butter in die Pfanne geben und die Zwiebel 4 Minuten weich braten. Knoblauch, Ingwer und restliches Garam Masala 1 Minute mitrösten.',
                'Tomaten und 100 ml Wasser zugeben und 10 Minuten köcheln. Wer es ganz glatt mag, püriert die Sauce kurz.',
                'Sahne und Hähnchen einrühren und 4–5 Minuten sanft ziehen lassen, bis das Fleisch durchgegart ist. Mit dem restlichen Salz abschmecken und mit Reis servieren.'],
         why='Hähnchenbrust und Joghurt liefern reichlich Protein, der Reis die Kohlenhydrate. Butter und Sahne sind echt, aber so dosiert, dass sie tragen statt zu beschweren.',
         tip='Schmeckt am zweiten Tag noch besser. Beim Aufwärmen einen Schluck Wasser zugeben und nur sanft erhitzen, dann bleibt das Hähnchen zart.',
         image='assets/food-33.webp'),
    # Die IDs stammen aus der ersten Fassung (Ofen/Schmoren, über 40 Minuten) und bleiben, damit Favoriten und Wochenplan gültig sind.
    dict(id='gefuellte-paprika', title='Paprika-Hack-Reispfanne mit Feta',
         description='Hack, Paprika und Reis garen zusammen in einer Pfanne in Tomatensauce, obendrauf Feta.',
         diet='fleisch', totalMinutes=30, activeMinutes=15, mealPrep=True,
         tags=['kraft', 'lauf', 'recovery', 'prep', 'protein', 'carbs', 'schnell'],
         ingredients=ing(('beeflean', 350, 'g'), ('rice', 130, 'g'), ('pepper', 3, 'Stück'), ('tomatocan', 400, 'g'),
                         ('feta', 80, 'g'), ('onion', 1, 'Stück'), ('garlic', 2, 'Zehe'), ('oil', 10, 'ml'),
                         ('paprika', 4, 'g'), ('herbs', 3, 'g'), ('salt', 3, 'g'), ('blackpepper', 1, 'g')),
         steps=['Zwiebel würfeln, Knoblauch hacken, Paprika in 1,5 cm große Würfel schneiden.',
                'Hack im heißen Öl in einer großen Pfanne mit Deckel 5 Minuten scharf anbraten und dabei krümeln. Zwiebel, Knoblauch und Paprikapulver 2 Minuten mitbraten.',
                'Paprika, Reis, Tomaten, 250 ml Wasser, Kräuter, Salz und Pfeffer zugeben und einmal aufkochen. Zugedeckt bei kleiner Hitze 15–18 Minuten garen, bis der Reis weich ist. Einmal umrühren und bei Bedarf einen Schluck Wasser nachgießen.',
                'Feta darüberbröseln, Deckel wieder auflegen und 2 Minuten ziehen lassen.'],
         why='Mageres Hack und Feta bringen rund 53 g Protein pro Portion, der Reis in der Pfanne liefert die Kohlenhydrate. Paprika und Tomaten sind die Gemüsebeilage gleich mit.',
         tip='Der Reis kommt roh in die Pfanne und nimmt die Tomatensauce auf, das gibt ihm Geschmack. Eine Pfanne mit Deckel ist wichtig, zur Not passt ein flacher Teller. Beim Aufwärmen einen Schluck Wasser zugeben.',
         image='assets/food-34.webp'),
    dict(id='linseneintopf', title='Schneller Linseneintopf mit Räuchertofu',
         description='Deftiger Eintopf aus Linsen, Kartoffeln und Karotte mit knusprigem Räuchertofu, abgeschmeckt mit Senf und Essig.',
         diet='vegetarisch', totalMinutes=30, activeMinutes=15, mealPrep=True,
         tags=['lauf', 'recovery', 'comfort', 'prep', 'protein', 'schnell'],
         ingredients=ing(('lentilcan', 400, 'g'), ('smokedtofu', 200, 'g'), ('potato', 300, 'g'), ('carrot', 150, 'g'),
                         ('leek', 150, 'g'), ('onion', 1, 'Stück'), ('vegstock', 700, 'ml'), ('oil', 10, 'ml'),
                         ('mustard', 15, 'g'), ('vinegar', 20, 'ml'), ('herbs', 2, 'g'), ('blackpepper', 1, 'g')),
         steps=['Zwiebel, Karotte und Kartoffeln in 1 cm kleine Würfel, Lauch in Ringe schneiden. Räuchertofu klein würfeln. Linsen abgießen und abspülen.',
                'Räuchertofu in einem großen Topf im Öl 4 Minuten rundum knusprig braten und herausnehmen.',
                'Zwiebel, Karotte und Kartoffeln im selben Topf 2 Minuten anschwitzen. Brühe und Kräuter zugeben und zugedeckt 10 Minuten köcheln.',
                'Lauch und Linsen zugeben und 5 Minuten weitergaren, bis die Kartoffeln weich sind. Ein Drittel des Eintopfs mit dem Stampfer oder Pürierstab zerdrücken, das macht ihn sämig.',
                'Senf und Essig einrühren, mit Pfeffer und bei Bedarf Salz abschmecken. Räuchertofu darübergeben.'],
         why='Linsen und Räuchertofu liefern zusammen rund 42 g pflanzliches Protein pro Portion und viele Ballaststoffe. Das macht lange satt, die Kartoffeln steuern Kohlenhydrate bei.',
         tip='Die Linsen aus der Dose sind schon gar, deshalb reichen 15 Minuten. Essig und Senf erst am Ende zugeben. Der Eintopf dickt über Nacht ein, beim Aufwärmen mit etwas Wasser lockern. Lässt sich gut einfrieren.',
         image='assets/food-35.webp'),
    dict(id='ofen-frittata', title='Kartoffel-Spinat-Frittata mit Feta',
         description='Dicke, saftige Eierschnitte aus der Pfanne mit Kartoffeln, Paprika und Spinat. Warm, kalt und unterwegs gut.',
         diet='vegetarisch', totalMinutes=30, activeMinutes=15, mealPrep=True,
         tags=['kraft', 'recovery', 'prep', 'schnell', 'protein'],
         ingredients=ing(('egg', 6, 'Stück'), ('cottage', 200, 'g'), ('potato', 350, 'g'), ('pepper', 1, 'Stück'),
                         ('spinach', 150, 'g'), ('onion', 1, 'Stück'), ('feta', 80, 'g'), ('oil', 10, 'ml'),
                         ('herbs', 2, 'g'), ('salt', 2, 'g'), ('blackpepper', 1, 'g')),
         steps=['Kartoffeln ungeschält in 1 cm kleine Würfel schneiden, Paprika und Zwiebel würfeln. Eier mit körnigem Frischkäse, Kräutern, Salz und Pfeffer verquirlen.',
                'Kartoffeln im Öl in einer großen Pfanne mit Deckel (24–26 cm) bei mittlerer Hitze zugedeckt 10 Minuten braten und zweimal wenden. Zwiebel und Paprika zugeben und 3 Minuten mitbraten.',
                'Spinat zugeben und 1 Minute zusammenfallen lassen. Eiermasse darübergießen und den Feta darüberbröseln.',
                'Deckel auflegen und bei kleiner Hitze 8–10 Minuten stocken lassen, bis die Oberfläche nicht mehr flüssig ist. 3 Minuten ruhen lassen und in Stücke schneiden.'],
         why='Eier, körniger Frischkäse und Feta bringen den Großteil der rund 47 g Protein pro Portion, die Kartoffeln liefern Kohlenhydrate. Alles gart in einer Pfanne.',
         tip='Mit Kartoffeln vom Vortag sparst du die ersten 10 Minuten. Die Hitze klein halten, sonst wird der Boden dunkel, bevor die Mitte stockt. Kalt als Schnitte im Büro genauso gut wie aufgewärmt.',
         image='assets/food-36.webp'),
    dict(id='haehnchen-tajine', title='Marokkanische Hähnchenpfanne mit Aprikosen',
         description='Zarte Hähnchenwürfel mit Kichererbsen, Karotte und Aprikosen in würziger Tomatensauce, dazu Couscous.',
         diet='fleisch', totalMinutes=30, activeMinutes=20, mealPrep=True,
         tags=['kraft', 'lauf', 'prep', 'protein', 'carbs'],
         ingredients=ing(('chicken', 350, 'g'), ('couscous', 130, 'g'), ('chickpea', 150, 'g'), ('carrot', 250, 'g'),
                         ('apricot', 50, 'g'), ('tomatocan', 400, 'g'), ('onion', 1, 'Stück'), ('garlic', 2, 'Zehe'),
                         ('cumin', 4, 'g'), ('cinnamon', 1, 'g'), ('oil', 10, 'ml'), ('salt', 3, 'g')),
         steps=['Hähnchen in 2 cm große Würfel schneiden und mit der Hälfte von Kreuzkümmel und Salz würzen. Zwiebel würfeln, Karotten grob raspeln, Aprikosen in Streifen schneiden, Knoblauch hacken. Kichererbsen abspülen.',
                'Hähnchen im heißen Öl in einer großen Pfanne 4 Minuten rundum anbraten. Zwiebel, Karotten, Knoblauch, restlichen Kreuzkümmel und Zimt zugeben und 3 Minuten mitbraten.',
                'Tomaten, Kichererbsen, Aprikosen und 100 ml Wasser zugeben und 10 Minuten offen köcheln, bis das Hähnchen durchgegart ist und die Sauce eindickt.',
                'Parallel den Couscous nach Packungsangabe quellen lassen und mit einer Gabel lockern. Die Pfanne mit dem restlichen Salz abschmecken und alles zusammen servieren.'],
         why='Hähnchen und Kichererbsen liefern rund 59 g Protein pro Portion, Couscous und Aprikosen schnelle und langsame Kohlenhydrate. Passt gut vor oder nach längeren Läufen.',
         tip='Die Aprikosen nicht weglassen, sie machen mit Zimt und Kreuzkümmel den Geschmack aus. Couscous getrennt aufbewahren, er saugt sonst die Sauce auf.',
         image='assets/food-37.webp'),
]
for r in NEW3:
    r.setdefault('difficulty', 'Einfach')
    r.setdefault('baseServings', 2)
    r['addedAt'] = '2026-12-18'
recipes.extend(NEW3)
for r in recipes:
    if r['id'] == 'porridge':
        r['meal'] = 'fruehstueck'
    r.setdefault('meal', 'hauptgericht')

# ---------------------------------------------------------------- Leicht-Varianten
# qty: neue Menge | swap: alte Zutat -> (neue Zutat, Menge) | add: (Zutat, Menge, Einheit) | remove
LIGHT = {
    'kokos-tofu': dict(qty={'rice': 80, 'tofu': 400, 'broccoli': 450, 'oil': 5, 'coconut': 110},
        note='Halbe Reismenge, mehr Brokkoli und Tofu. Normale Kokosmilch, nur gut die Hälfte, dafür mehr Wasser in der Sauce.'),
    'tomaten-tofu-pasta': dict(qty={'zucchini': 450, 'oil': 8}, swap={'pasta': ('lentilpasta', 140)},
        note='Linsennudeln statt Pasta: deutlich mehr Protein, weniger Kohlenhydrate. Garzeit laut Packung, meist nur 6–8 Minuten.'),
    'lachs-bowl': dict(qty={'rice': 70, 'salmon': 340, 'broccoli': 350, 'cucumber': 300, 'oil': 5},
        note='Weniger Reis, mehr Gemüse und etwas mehr Lachs. Der Lachs braucht kaum Öl, er bringt sein eigenes Fett mit.'),
    'carbonara': dict(qty={'pasta': 130, 'guanciale': 45, 'pecorino': 40, 'egg': 5}, add=[('zucchini', 250, 'g')],
        note='Normale Pasta, nur weniger davon – Linsennudeln geben kaum Stärke ab, und ohne Stärke bindet die Eiersauce nicht. Dafür ein Ei mehr, etwas weniger Guanciale und Pecorino, Zucchini in feinen Streifen die letzten 2 Minuten mitgaren.'),
    'burrito-bowl': dict(qty={'rice': 40, 'kidney': 240, 'corn': 0, 'tomato': 350, 'avocado': 50, 'oil': 5}, swap={'yogurt': ('skyr', 200)}, add=[('tofu', 200, 'g')],
        note='Knuspriger, gewürzter Tofu statt Mais und viel Reis. Dazu mehr Tomaten, weniger Avocado und Skyr statt Joghurt.'),
    'chicken-potato': dict(qty={'potato': 380, 'zucchini': 400, 'oil': 10, 'chicken': 340}, swap={'yogurt': ('skyr', 200)},
        note='Weniger Kartoffeln, mehr Zucchini und Hähnchen. Skyr statt Joghurt für den Dip.'),
    'ofengnocchi': dict(qty={'gnocchi': 180, 'zucchini': 450, 'spinach': 200, 'feta': 120, 'oil': 8}, add=[('chickpea', 150, 'g')],
        note='Weniger Gnocchi, dafür abgetropfte Kichererbsen mit aufs Blech – sie werden knusprig und bringen Protein. Echter Feta, nur etwas weniger: Light-Feta schmilzt im Ofen nicht, er wird gummiartig.'),
    'chili': dict(qty={'rice': 0, 'corn': 60}, add=[('skyr', 200, 'g'), ('pepper', 1, 'Stück')],
        note='Ohne Reis, dafür mit einer zweiten Paprika und einem großen Klecks Skyr obendrauf. Satt macht es trotzdem.'),
    'linsen-bolognese': dict(qty={'oil': 8}, swap={'pasta': ('lentilpasta', 130)}, add=[('zucchini', 250, 'g')],
        note='Linsennudeln statt Pasta, gewürfelte Zucchini mit den Karotten anschwitzen.'),
    'erdnuss-nudeln': dict(qty={'noodles': 80, 'tofu': 350, 'broccoli': 450, 'peanut': 25, 'oil': 5},
        note='Halbe Nudelmenge, mehr Brokkoli und Tofu. Etwas weniger Erdnussmus, dafür die Sauce mit mehr Zitrone abschmecken.'),
    'couscous-bowl': dict(qty={'couscous': 70, 'cucumber': 350, 'feta': 80}, add=[('skyr', 150, 'g')],
        note='Halbe Couscous-Menge und etwas weniger echter Feta, dazu ein Skyr-Zitronen-Dip: Skyr mit etwas vom Zitronendressing glatt gerührt.'),
    'doener-bowl': dict(qty={'pita': 70, 'lettuce': 220, 'chicken': 340}, swap={'yogurt': ('skyr', 220)},
        note='Weniger Fladenbrot, mehr Salat und Hähnchen. Knoblauch-Skyr statt Joghurt.'),
    'teriyaki-lachs': dict(qty={'rice': 70, 'honey': 10, 'broccoli': 450, 'salmon': 340},
        note='Weniger Reis und Honig, mehr Brokkoli. Die Glasur bleibt trotzdem glänzend, wenn du sie einen Moment länger einkochst.'),
    'shakshuka': dict(qty={'bread': 40, 'oil': 5}, add=[('cottage', 200, 'g')],
        note='Weniger Brot und Öl. Körnigen Frischkäse in die Sauce geben, bevor die Eier hineinkommen – das macht sie cremig und bringt Protein.'),
    'pesto-orzo': dict(qty={'orzo': 90, 'spinach': 250, 'pesto': 25, 'oil': 0, 'chicken': 340}, add=[('zucchini', 250, 'g')],
        note='Halbe Orzo-Menge mit weniger Kochwasser, dazu mitgekochte Zucchini. Hähnchen im eigenen Saft anbraten, Pesto sparsam.'),
    'hack-kartoffel': dict(qty={'potato': 350, 'zucchini': 350, 'oil': 5}, swap={'beef': ('beeflean', 300)},
        note='Mageres Rinderhack, weniger Kartoffeln und mehr Zucchini.'),
    'kartoffel-quark': dict(qty={'potato': 450, 'quark': 500, 'oil': 8},
        note='Weniger Kartoffeln, mehr Quark. Mit 8 ml Öl werden die Spalten trotzdem knusprig, wenn sie nebeneinander liegen.'),
    'chicken-wrap': dict(qty={'wrap': 2, 'kidney': 80, 'lettuce': 200, 'chicken': 300}, swap={'yogurt': ('skyr', 150)},
        note='Ein Wrap pro Portion, dafür prall gefüllt. Extra Salat als Beilage, Skyr statt Joghurt.'),
    'pilz-reis': dict(qty={'rice': 40, 'whitebeans': 250, 'mushroom': 400, 'oil': 5}, swap={'yogurt': ('skyr', 200)}, add=[('egg', 2, 'Stück')],
        note='Weniger Reis und Öl, mehr Pilze. Skyr statt Joghurt und pro Portion ein Spiegelei obendrauf.'),
    'porridge': dict(qty={'oats': 60, 'banana': 80, 'milk': 150, 'skyr': 300, 'walnuts': 0}, add=[('berries', 150, 'g')],
        note='Weniger Haferflocken, Banane und Milch, dafür mehr Skyr und Beeren. Ohne Walnüsse.'),
    'gyros-pfanne': dict(qty={'rice': 60, 'chicken': 380}, add=[('tomato', 300, 'g')],
        note='Weniger Reis, etwas mehr Hähnchen und ein Bett aus Tomatenscheiben unter dem Gyros.'),
    'beef-brokkoli': dict(qty={'rice': 70, 'honey': 5, 'broccoli': 500, 'beefstrips': 340},
        note='Weniger Reis und Honig, mehr Brokkoli und Fleisch.'),
    'ofenlachs': dict(qty={'salmon': 330, 'potato': 250, 'greenbeans': 400, 'oil': 5},
        note='Halbe Kartoffelmenge, mehr Bohnen, weniger Öl und etwas mehr Lachs.'),
    'linsen-dal': dict(qty={'rice': 0, 'spinach': 250}, add=[('skyr', 200, 'g')],
        note='Ohne Reis, mit mehr Spinat und einem Klecks Skyr (dann nicht mehr vegan). Das Dal ist sättigend genug.'),
    'overnight-oats': dict(qty={'oats': 60, 'skyr': 420, 'honey': 0, 'chia': 15},
        note='Weniger Haferflocken, mehr Skyr, ohne Honig – die Beeren bringen genug Süße.'),
    'huettenkaese-ruehrei': dict(qty={'egg': 3, 'bread': 60, 'cottage': 300, 'spinach': 150},
        note='Eine Scheibe Brot statt zwei, ein Ei weniger, dafür mehr Hüttenkäse und Spinat.'),
    'protein-pancakes': dict(qty={'oats': 60, 'banana': 50, 'skyr': 350, 'berries': 200},
        note='Weniger Haferflocken und Banane, dafür ein Ei-Skyr-Teig mit mehr Skyr. Die Pancakes werden etwas dünner – kleiner backen, dann klappt das Wenden.'),
    'fruehstueckswrap': dict(qty={'wrap': 1, 'cottage': 250, 'spinach': 150, 'tomato': 200},
        note='Eine Tortilla für zwei: halbieren, jede Hälfte zur Tüte falten und füllen, den Rest Rührei daneben. Dafür mehr Hüttenkäse, Spinat und Tomaten.'),
    'asia-hack-pfanne': dict(qty={'rice': 60, 'greenbeans': 550, 'oil': 5, 'beeflean': 430},
        note='Weniger als die halbe Reismenge, dafür mehr Bohnen, etwas mehr Hack und weniger Öl – mageres Hack brät auch so schön krümelig.'),
    'knoblauch-haehnchen-pasta': dict(qty={'pasta': 110, 'chicken': 400, 'mushroom': 400, 'cream': 50, 'stock': 200, 'panko': 15, 'oil': 12},
        note='Weniger Pasta, dafür mehr Hähnchen und Pilze. Die Sauce bleibt echt: etwas weniger Sahne, dafür mehr Brühe und das stärkehaltige Kochwasser – kein Frischkäse-Ersatz.'),
    'gebratener-reis': dict(qty={'rice': 70, 'tofu': 250, 'oil': 8}, add=[('broccoli', 250, 'g')],
        note='Halbe Reismenge, mehr Tofu und klein geschnittener Brokkoli, der mit Karotte und Erbsen in die Pfanne kommt.'),
    'butter-chicken': dict(qty={'rice': 60, 'chicken': 390}, add=[('cauliflower', 300, 'g')],
        note='Die Sauce bleibt genau wie im Original, mit echter Butter und Sahne. Gespart wird am Reis. Dafür Blumenkohl in kleinen Röschen, der die 10 Minuten in der Tomatensauce mitgart, und etwas mehr Hähnchen.'),
    'gefuellte-paprika': dict(qty={'rice': 60, 'beeflean': 420, 'feta': 55},
        note='Knapp die Hälfte vom Reis, dafür etwas mehr Hack. Die Tomatensauce bleibt wie im Original, echter Feta, nur etwas weniger.'),
    'linseneintopf': dict(qty={'lentilcan': 300, 'potato': 60, 'smokedtofu': 265, 'leek': 250},
        note='Deutlich weniger Kartoffeln und etwas weniger Linsen, dafür mehr Lauch und Räuchertofu. Brühe, Senf und Essig bleiben gleich.'),
    'ofen-frittata': dict(qty={'potato': 90, 'cottage': 250, 'feta': 60, 'spinach': 200}, add=[('zucchini', 250, 'g')],
        note='Ein Drittel der Kartoffeln, dafür Zucchiniwürfel, die mit in die Pfanne kommen. Echter Feta, nur etwas weniger.'),
    'haehnchen-tajine': dict(qty={'couscous': 50, 'chicken': 410, 'apricot': 35, 'carrot': 350},
        note='Weniger Couscous und ein paar Aprikosen weniger, dafür mehr Karotten und Hähnchen. Die Sauce bleibt unverändert.'),
}


# Kochschritte, die in der Leicht-Version anders lauten (Schrittnummer -> Text). Alles andere gilt für beide.
# Mengen in ml und g rechnet die App auf die Portionen um; sie beziehen sich hier auf baseServings.
LIGHT_STEPS = {
    'kokos-tofu': {3: 'Gemüse, Kokosmilch und 240 ml Wasser zugeben. 8–10 Minuten köcheln lassen, bis das Gemüse gar ist.'},
    'tomaten-tofu-pasta': {
        1: 'Linsennudeln nach Packungsangabe in Salzwasser kochen, sie brauchen meist nur 6–8 Minuten. Eine Tasse Kochwasser auffangen.',
        4: 'Tomaten und Kräuter einrühren, 8 Minuten köcheln. Linsennudeln untermischen, mit Kochwasser lockern und würzen.'},
    'carbonara': {
        1: 'Zucchini in feine Streifen schneiden. Pasta in leicht gesalzenem Wasser kochen und die Zucchini die letzten 2 Minuten mitgaren. Gewürfelten Guanciale ohne zusätzliches Öl langsam knusprig auslassen.',
        3: 'Pasta und Zucchini zum Guanciale geben. Pfanne vom Herd nehmen und kurz abkühlen lassen.'},
    'burrito-bowl': {
        1: 'Reis nach Packungsangabe garen. Bohnen abspülen.',
        2: 'Zwiebel würfeln, Tofu zerbröseln. Beides mit den Gewürzen im Öl 6 Minuten knusprig braten. Bohnen und 50 ml Wasser zugeben und 3 Minuten erwärmen.',
        3: 'Tomaten und Avocado würfeln. Skyr mit Zitronensaft und Salz verrühren.',
        4: 'Reis, Tofu-Bohnen und Gemüse anrichten, mit dem Skyr servieren.'},
    'chicken-potato': {4: 'Knoblauch hacken und mit Skyr verrühren. Als Dip dazugeben.'},
    'ofengnocchi': {2: 'Gnocchi ungekocht mit abgetropften Kichererbsen, Gemüse, Öl, Kräutern und Pfeffer auf dem Blech mischen.'},
    'chili': {
        1: 'Zwiebel, Knoblauch und Paprika würfeln. Linsen abspülen.',
        4: 'Abgespülte Bohnen und Mais zugeben, 5 Minuten erwärmen. Würzen und mit einem großen Klecks Skyr servieren.'},
    'linsen-bolognese': {
        1: 'Zwiebel, Knoblauch, Karotten und Zucchini fein würfeln, Linsen abspülen.',
        2: 'Zwiebel, Karotten und Zucchini im Öl 5 Minuten anschwitzen. Knoblauch und Kräuter kurz mitbraten.',
        4: 'Linsennudeln parallel garen. Sauce würzen und mit den Nudeln servieren.'},
    'couscous-bowl': {
        3: 'Zitronensaft, Öl, Kräuter und Salz zu einem Dressing verrühren. Etwas davon mit Skyr und einem Schluck Wasser zu einem Dip glatt rühren.',
        4: 'Alles bis auf den Dip mischen und abschmecken. Dip dazu servieren, zum Mitnehmen getrennt einpacken und kalt stellen.'},
    'doener-bowl': {3: 'Salat waschen, Gemüse schneiden. Skyr mit gehacktem Knoblauch verrühren.'},
    'teriyaki-lachs': {3: 'Lachs im Öl je nach Dicke 4–5 Minuten pro Seite durchgaren. Sauce zugeben und 2–3 Minuten sanft einkochen, bis sie glänzt.'},
    'shakshuka': {2: 'Knoblauch und Gewürze kurz mitrösten, Tomaten zugeben und 10 Minuten köcheln. Körnigen Frischkäse unterrühren.'},
    'pesto-orzo': {
        1: 'Hähnchen klein würfeln und in einer beschichteten Pfanne ohne Öl 5 Minuten anbraten. Knoblauch hacken, Tomaten halbieren, Zucchini würfeln.',
        2: 'Knoblauch und Orzo kurz mitbraten, Tomaten, Zucchini, Salz und 300 ml Wasser zugeben.'},
    'chicken-wrap': {
        3: 'Tortillas nach Packungsangabe erwärmen und mit Skyr bestreichen.',
        4: 'Füllung verteilen, Seiten einklappen und eng aufrollen. Pro Portion einen Wrap servieren, den restlichen Salat dazu.'},
    'pilz-reis': {4: 'Reis unterheben. Vom Herd nehmen, Skyr und Kräuter unterrühren und würzen. Pro Portion ein Ei in einer beschichteten Pfanne als Spiegelei braten und daraufsetzen.'},
    'porridge': {
        1: 'Haferflocken mit Milch und 120 ml Wasser zum Köcheln bringen.',
        4: 'Auf Schalen verteilen, mit Skyr, Beeren und übriger Banane servieren.'},
    'gyros-pfanne': {
        2: 'Paprika und Zwiebel in Streifen, Tomaten in Scheiben schneiden. Gurke grob raspeln, kräftig ausdrücken und mit Skyr, einer gepressten Knoblauchzehe und etwas Salz verrühren.',
        4: 'Gemüse und restlichen Knoblauch im übrigen Öl 4 Minuten braten. Hähnchen zurückgeben, auf den Tomaten anrichten und mit Reis und Tzatziki servieren.'},
    'linsen-dal': {
        1: 'Zwiebel und Knoblauch fein hacken, Linsen abspülen.',
        4: 'Spinat unterrühren und zusammenfallen lassen. Salzen und mit einem Klecks Skyr servieren.'},
    'overnight-oats': {4: 'Morgens den restlichen Skyr daraufgeben. Bei Bedarf mit etwas Milch lockern.'},
    'protein-pancakes': {1: 'Haferflocken, Banane, Eier, 150 g vom Skyr, Backpulver und Zimt im Mixer oder mit dem Pürierstab zu einem glatten Teig verarbeiten. 5 Minuten quellen lassen.'},
    'fruehstueckswrap': {
        3: 'Tortilla in einer trockenen Pfanne 30 Sekunden pro Seite erwärmen und halbieren.',
        4: 'Pro Portion eine Hälfte zur Tüte falten und mit Rührei, Tomaten und Hüttenkäse füllen. Den Rest daneben anrichten.'},
    'gebratener-reis': {
        1: 'Den Reis am besten schon am Vortag garen und kalt stellen. Tofu zerbröseln, Karotte und Brokkoli klein schneiden, Frühlingszwiebeln in Ringe schneiden.',
        2: 'Tofu in der Hälfte des Öls 5 Minuten knusprig braten. Karotte, Brokkoli, Erbsen und das Weiße der Frühlingszwiebeln 5 Minuten mitbraten.'},
    'butter-chicken': {4: 'Blumenkohl in kleine Röschen teilen und mit Tomaten und 100 ml Wasser zugeben. Zugedeckt 10–12 Minuten köcheln, bis er gar ist.'},
    'ofen-frittata': {
        1: 'Kartoffeln ungeschält und Zucchini in 1 cm kleine Würfel schneiden, Paprika und Zwiebel würfeln. Eier mit körnigem Frischkäse, Kräutern, Salz und Pfeffer verquirlen.',
        2: 'Kartoffeln im Öl in einer großen Pfanne mit Deckel (24–26 cm) bei mittlerer Hitze zugedeckt 5 Minuten braten. Zucchini, Zwiebel und Paprika zugeben und 6 Minuten mitbraten.'},
    'gefuellte-paprika': {3: 'Paprika, Reis, Tomaten, 200 ml Wasser, Kräuter, Salz und Pfeffer zugeben und einmal aufkochen. Zugedeckt bei kleiner Hitze 15–18 Minuten garen, bis der Reis weich ist. Einmal umrühren und bei Bedarf einen Schluck Wasser nachgießen.'},
}


def base(q, u):
    m = {'kg': ('g', 1000), 'l': ('ml', 1000), 'EL': ('ml', 15), 'TL': ('ml', 5)}
    return (q * m[u][1], m[u][0]) if u in m else (q, u)


def nutr(r, ingredients):
    n = {'kcal': 0, 'protein': 0, 'carbs': 0, 'fat': 0}
    for i in ingredients:
        f = foods[i['foodId']]
        q, u = base(i['quantity'], i['unit'])
        assert u == f['unit'], (r['id'], i)
        for k in n:
            n[k] += f['per100g'][k] * q * f['gramsPerUnit'] / 100 / r['baseServings']
    return n


def apply_light(r, ops):
    out = []
    for i in r['ingredients']:
        fid = i['foodId']
        if fid in ops.get('swap', {}):
            nid, q = ops['swap'][fid]
            out.append({'foodId': nid, 'quantity': float(q), 'unit': foods[nid]['unit'], 'replaces': fid})
            continue
        if fid in ops.get('remove', []):
            continue
        q = ops.get('qty', {}).get(fid, i['quantity'])
        if q == 0:
            continue
        out.append({**i, 'quantity': float(q)})
    for fid, q, u in ops.get('add', []):
        existing = next((x for x in out if x['foodId'] == fid), None)
        if existing:
            existing['quantity'] += q
        else:
            out.append({'foodId': fid, 'quantity': float(q), 'unit': u, 'added': True})
    for k in ops.get('qty', {}):
        assert any(i['foodId'] == k for i in r['ingredients']), (r['id'], 'qty for missing', k)
    return out


LIGHT_SUBSTITUTES = {'creamlight', 'fetalight', 'coconutlight'}
errors = []
print(f"{'Rezept':24} {'kcal':>9} {'Prot':>9} {'KH':>9} {'Fett':>9}")
for r in recipes:
    r['vegan'] = r['diet'] == 'vegetarisch' and not any(i['foodId'] in ANIMAL for i in r['ingredients'])
    ops = LIGHT.get(r['id'])
    if not ops:
        errors.append('Keine Leicht-Variante: ' + r['id'])
        continue
    li = apply_light(r, ops)
    r['light'] = {'ingredients': li, 'note': ops['note'],
                  'vegan': r['diet'] == 'vegetarisch' and not any(i['foodId'] in ANIMAL for i in li)}
    ls = LIGHT_STEPS.get(r['id'])
    if ls:
        assert all(1 <= n <= len(r['steps']) for n in ls), (r['id'], 'Schrittnummer')
        r['light']['steps'] = [ls.get(n, t) for n, t in enumerate(r['steps'], 1)]
    a, b = nutr(r, r['ingredients']), nutr(r, li)
    print(f"{r['id']:24} {a['kcal']:4.0f}>{b['kcal']:4.0f} {a['protein']:4.0f}>{b['protein']:4.0f} {a['carbs']:4.0f}>{b['carbs']:4.0f} {a['fat']:4.0f}>{b['fat']:4.0f}")
    if b['kcal'] > a['kcal'] * 0.9: errors.append(f"{r['id']}: kcal nur {b['kcal']/a['kcal']:.0%}")
    if b['protein'] < a['protein']: errors.append(f"{r['id']}: Protein sinkt")
    if b['carbs'] > a['carbs'] * 0.75: errors.append(f"{r['id']}: KH nur {b['carbs']/a['carbs']:.0%}")
    assert len(r['ingredients']) <= 12, r['id']
    assert len(li) <= 12, (r['id'], 'Leicht-Version über 12 Zutaten')
    if r['addedAt'] >= '2026-12-01' and r['totalMinutes'] > 35: errors.append(f"{r['id']}: {r['totalMinutes']} min, zu lang für die App (höchstens 35)")
    if r['addedAt'] >= '2026-12-01':
        # Leicht-Versionen sparen an Menge und Beilage, nie an der Soße und nie über fettreduzierten Ersatz
        assert not {i['foodId'] for i in li} & LIGHT_SUBSTITUTES, (r['id'], 'fettreduzierter Ersatz')

# Kategorien automatisch prüfen (gleiche Definition wie in der App)
for r in recipes:
    n = nutr(r, r['ingredients'])
    if 'protein' in r['tags'] and n['protein'] < 30: errors.append(f"{r['id']}: als proteinreich markiert, {n['protein']:.0f} g")
    if 'carbs' in r['tags'] and n['carbs'] < 75: r['tags'].remove('carbs')
    if 'schnell' in r['tags'] and r['activeMinutes'] > 15: errors.append(f"{r['id']}: schnell, aber {r['activeMinutes']} min aktiv")

# Solange ein Foto fehlt, zeigt die App den Platzhalter. Datei ablegen, Build starten, fertig.
missing = []
for r in recipes:
    if not (ROOT / r['image']).exists():
        missing.append(r['image'])
        r['image'] = 'assets/platzhalter.svg'

out = {'schemaVersion': 2, 'foods': foods, 'recipes': recipes,
       'nutritionNote': src['nutritionNote']}
(ROOT / 'catalog.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(len(recipes), 'Rezepte,', len(foods), 'Zutaten')
if missing:
    print('Foto fehlt noch (Platzhalter aktiv):', ', '.join(missing))
if errors:
    print('\nHINWEISE:\n' + '\n'.join(errors))

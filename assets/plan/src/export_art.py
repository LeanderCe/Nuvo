#!/usr/bin/env python3
"""Exports the v8 plan drawings (brush symbols + balance plate) to assets/plan/plan-art.json.
server/template.ts reads that file. Run again only when a drawing changes:
python3 assets/plan/src/export_art.py
The plate portions are placeholders {{P0}} {{P1}} {{P2}}; the template fills them per person."""
import json, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from wel_icons import SYM, INK_NUT
import wel_icons
from plate_art import plate

icons = {k: f() for k, f in SYM.items()}
for k in ('drop', 'glass', 'plus', 'minus', 'flame', 'climb'):
    if hasattr(wel_icons, k):
        icons[k] = getattr(wel_icons, k)()
pl = plate([('Vegetables & fruit', '{{P0}}', .5, 'veg'), ('Wholegrains', '{{P1}}', .25, 'grain'), ('Protein', '{{P2}}', .25, 'prot')], icon_ink=INK_NUT)
(HERE.parent / 'plan-art.json').write_text(json.dumps({'icons': icons, 'plate': pl}))
print('ok', len(icons), 'icons')

"""Well-being symbols in a brush-glyph style (thick round strokes, dots, slightly organic curves).
Original drawings inspired by David's reference sheets (wellness glyph set + nature/whole/meditation icons).
Each function returns SVG elements drawn in a 40x40 box; use sym(name, size, color) for a full <svg>.
Opaque colours only."""

def _s(d, w=3.4):
    return f'<path d="{d}" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'

def _dot(x, y, r=2.1):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="currentColor"/>'

def sun():  # wake + daylight
    o = _s('M20 13.2 C24.4 13 27 16.2 26.9 20.2 C26.8 24.3 23.8 27 19.9 26.9 C15.9 26.7 13.1 23.9 13.2 19.8 C13.3 16 16.2 13.3 20 13.2 Z')
    for x, y in [(20, 5.5), (30.4, 9.6), (34.5, 20), (30.4, 30.4), (20, 34.5), (9.6, 30.4), (5.5, 20), (9.6, 9.6)]:
        o += _dot(x, y, 1.9)
    return o

def cup():  # last caffeine: bowl with rising steam
    o = _s('M8 21 C8.5 29 13.5 33.5 20 33.5 C26.5 33.5 31.5 29 32 21 Z')
    o += _s('M16 16 C13.6 13.4 18 11.4 15.6 7.4', 3) + _s('M23.6 16 C21.2 13.4 25.6 11.4 23.2 7.4', 3)
    return o

def eye_closed():  # screens off: resting eye, lashes down, dots above
    o = _s('M6.5 19 C12 26.5 28 26.5 33.5 19')
    o += _s('M12.4 24.4 L10.6 28.6', 3) + _s('M20 26 L20 30.6', 3) + _s('M27.6 24.4 L29.4 28.6', 3)
    o += _dot(13, 11.5, 1.9) + _dot(20, 9.6, 1.9) + _dot(27, 11.5, 1.9)
    return o

def moon():  # lights out
    o = _s('M24.5 7.5 C16 8.4 11 14.6 11.4 21.4 C11.8 28.4 18 33.4 25.2 32.4 C29 31.8 31.6 30 33 27.6 C25.4 29.4 18.8 24.6 18.4 17.6 C18.1 13.2 20.4 9.6 24.5 7.5 Z', 3.2)
    o += _dot(30.5, 12.5, 2)
    return o

def rise():  # weekends up by 08:15: half sun over a bowl, rays as dots
    o = _s('M7 22.5 C7.6 29.4 13 33.6 20 33.6 C27 33.6 32.4 29.4 33 22.5 Z')
    o += f'<path d="M13.4 22.5 C13.6 18.4 16.4 16 20 16 C23.6 16 26.4 18.4 26.6 22.5 Z" fill="currentColor"/>'
    o += _dot(20, 8.6, 1.9) + _dot(11.6, 11.8, 1.9) + _dot(28.4, 11.8, 1.9) + _dot(6.6, 17.6, 1.7) + _dot(33.4, 17.6, 1.7)
    return o

def waves():  # breathing / calm
    return (_s('M5.5 14 C9.5 10 13.5 10 17 13.4 C20.5 16.8 24.5 16.8 28 13.4 C30.4 11.2 32.6 10.8 34.5 11.6')
            + _s('M5.5 21.6 C9.5 17.6 13.5 17.6 17 21 C20.5 24.4 24.5 24.4 28 21 C30.4 18.8 32.6 18.4 34.5 19.2')
            + _s('M5.5 29.2 C9.5 25.2 13.5 25.2 17 28.6 C20.5 32 24.5 32 28 28.6 C30.4 26.4 32.6 26 34.5 26.8'))

def tree():  # green space: branching tree, dot root
    o = _s('M20 30 C20.2 22 19.8 14 20 6')
    o += _s('M20 24 C15.6 22.6 11 18 9.8 12.4') + _s('M20 24 C24.4 22.6 29 18 30.2 12.4')
    o += _s('M20 18 C17.4 16.6 15.2 13.8 14.6 10.6', 3) + _s('M20 18 C22.6 16.6 24.8 13.8 25.4 10.6', 3)
    o += _s('M11.2 16.4 C8.6 16.8 6.6 15.8 5.4 14.2', 2.8) + _s('M28.8 16.4 C31.4 16.8 33.4 15.8 34.6 14.2', 2.8)
    o += _dot(20, 35, 2.2)
    return o

def meditate():  # stress tool: seated figure over a bowl
    o = _dot(20, 9, 3.6)
    o += _s('M9 15 C11 20 15 22.4 20 22.4 C25 22.4 29 20 31 15')
    o += _s('M8 26.5 C8.8 31.6 13.6 34.4 20 34.4 C26.4 34.4 31.2 31.6 32 26.5 Z')
    return o

def spiral():  # whole / mind
    return _s('M21 20.4 C21.6 18.6 19.6 17.2 18 18.2 C15.8 19.6 16.6 23.4 19.6 23.8 C23.4 24.4 25.6 20.6 24.4 17.2 C23 13.4 17.8 12.2 14.4 14.8 C10.6 17.8 11 24.4 15 27.4 C19.6 30.8 27 29.4 29.6 24 C32.2 18.6 29.4 11.4 23.4 9.6 C20 8.6 16.4 9 13.4 10.6')

SYM = dict(sun=sun, cup=cup, eye=eye_closed, moon=moon, rise=rise, waves=waves, tree=tree, meditate=meditate, spiral=spiral)

def sym(name, size_mm=None, color='#24170F', cls='sym'):
    st = f' style="color:{color};width:{size_mm}mm;height:{size_mm}mm"' if size_mm else f' style="color:{color}"'
    return f'<svg class="{cls}" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"{st}>{SYM[name]()}</svg>'

def sym_at(name, cx, cy, size, color):
    """Place a symbol inside another SVG, centred on (cx, cy), size in user units."""
    k = size / 40
    return f'<g transform="translate({cx - size/2:.1f} {cy - size/2:.1f}) scale({k:.3f})" style="color:{color}">{SYM[name]()}</g>'

# ---- one symbol set for the whole plan (same brush style, same stroke, same 40-unit box) ----
def drop():  # healthy fats: oil drop + nut
    o = _s('M16 6.5 C12 13 8 17.6 8 23 C8 28.2 11.6 31.6 16 31.6 C20.4 31.6 24 28.2 24 23 C24 17.6 20 13 16 6.5 Z')
    o += _s('M28.6 21.6 C32.6 21.6 34.6 25.6 33.6 29.4 C32.8 32.6 29.8 34.4 27.4 33.4 C24.6 32.2 24.4 27.4 25.6 24.6 C26.2 23 27.2 21.6 28.6 21.6 Z', 3)
    o += _dot(13.4, 22.6, 1.6)
    return o

def glass():  # drinks: glass with a water line
    o = _s('M10 7.5 L12.6 32 C12.8 33.4 13.8 34 15 34 L25 34 C26.2 34 27.2 33.4 27.4 32 L30 7.5')
    o += _s('M11.6 17.6 C15 15.4 17.6 19.6 20.6 17.4 C23.6 15.2 26 18.8 28.6 17', 3)
    return o

def plus():
    return _s('M20 9 V31') + _s('M9 20 H31')

def minus():
    return _s('M9 20 H31')

def flame():  # warm-up
    o = _s('M20 34 C12.6 34 9 28.6 9.6 23.4 C10.2 18 14.4 15.6 15.6 9.6 C19.6 12.6 21 16 20.6 19.4 C23 18 24.2 15.6 24.4 13 C28.8 16.8 31 21.2 30.4 25.6 C29.8 30.4 25.8 34 20 34 Z')
    o += _dot(20, 27.4, 2.2)
    return o

def climb():  # progression: rising steps with a dot on top
    o = _s('M6 33 H13 V26 H20 V19 H27 V12 H34')
    o += _dot(31, 6.6, 2.3)
    return o

def steps_icon():  # every day: two footprints
    o = _s('M13.6 9.4 C16.6 9.4 17.6 13.4 17.2 16.6 C16.8 19.6 15.4 21.4 13 21.4 C10.6 21.4 9.4 19 9.6 15.8 C9.8 12.4 11.2 9.4 13.6 9.4 Z', 3)
    o += _s('M26.4 18.4 C29.4 18.4 30.6 22.4 30.4 25.6 C30.2 28.6 28.6 30.4 26.2 30.4 C23.8 30.4 22.6 28 22.8 24.8 C23 21.4 24 18.4 26.4 18.4 Z', 3)
    o += _dot(13.2, 26, 2.1) + _dot(26.4, 35, 2.1)
    return o

def hold():  # bouldering: a peak with a hold
    o = _s('M4.5 33 L15.6 13.4 L21 21.6 L25.6 15.4 L35.5 33 Z')
    o += _dot(25.6, 8, 2.3)
    return o

def dumbbell():  # gym session
    o = _s('M13.6 20 H26.4')
    o += _s('M9.4 12.6 V27.4', 3.8) + _s('M13.6 10.6 V29.4', 3.8) + _s('M26.4 10.6 V29.4', 3.8) + _s('M30.6 12.6 V27.4', 3.8)
    return o

SYM.update(drop=drop, glass=glass, plus=plus, minus=minus, flame=flame, climb=climb, feet=steps_icon, hold=hold, dumbbell=dumbbell)

# section ink colours (deep tints of the coach colours, readable on white)
INK_FIT = '#C4643C'
INK_WEL = '#5F7FAD'
INK_NUT = '#6B8B58'

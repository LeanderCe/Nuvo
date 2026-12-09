"""Hand-drawn style food icons for the balance plate, closer to David's 'Balance Plate' reference:
loose ink lines, varied stroke weight, a few solid ink accents. Original drawings. Coordinates are
centred on (0,0) in roughly a 60x60 box; plate_art places and scales them."""

def _g(body, x, y, s, c, sw=1.9):
    return (f'<g transform="translate({x},{y}) scale({s})" fill="none" stroke="{c}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round">{body.replace("{c}", c)}</g>')

def leafy_greens(x, y, s, c):
    # a big crumpled lettuce/chard leaf standing up, two small spinach leaves and berries (ref: 'leafy greens & salad')
    b = ('<path d="M-2 26 C-4 18 -14 12 -13 0 C-12 -10 -17 -16 -9 -22 C-5 -26 1 -22 3 -26 C9 -27 12 -20 11 -13 '
         'C16 -8 13 0 15 6 C17 13 9 16 6 22 C4 25 2 26 -2 26 Z"/>'
         '<path d="M-2 26 C0 14 1 2 0 -10 C0 -16 2 -20 4 -23" stroke-width="1.3"/>'
         '<path d="M0 12 C-4 9 -7 7 -9 3 M1 3 C-3 0 -6 -3 -8 -8 M0 -6 C3 -9 6 -12 8 -16 M1 6 C4 3 8 2 11 -2" stroke-width="1"/>'
         '<path d="M-6 -15 C-8 -11 -6 -8 -3 -9 M7 -19 C9 -17 8 -14 6 -14 M-11 6 C-13 9 -11 12 -9 11" stroke-width="1"/>'
         # small spinach leaves at the bottom right
         '<path d="M14 22 C16 15 23 14 26 17 C25 22 19 25 14 22 Z"/><path d="M14 22 C18 20 21 18 24 17" stroke-width=".9"/>'
         '<path d="M-14 22 C-18 17 -24 18 -25 21 C-22 25 -17 25 -14 22 Z"/>'
         # berries
         '<circle cx="-22" cy="-4" r="2.2" fill="{c}" stroke="none"/><circle cx="-19" cy="-10" r="1.8"/><circle cx="21" cy="5" r="1.9" fill="{c}" stroke="none"/>')
    return _g(b, x, y, s, c)

def tomatoes(x, y, s, c):
    # two tomatoes with star calyx, one cut open with seeds, and a few peas (ref: 'other fruit & veg')
    b = ('<path d="M-14 4 C-22 4 -24 -8 -16 -12 C-10 -15 -4 -11 -4 -4 C-4 2 -8 5 -14 4 Z"/>'
         '<path d="M-14 -12 L-13 -18 M-18 -13 L-13 -11 L-9 -14 M-16 -10 L-13 -11 L-12 -8" stroke-width="1.3"/>'
         '<path d="M4 8 C-3 8 -4 -2 2 -5 C7 -7 13 -4 13 2 C13 7 9 9 4 8 Z"/>'
         '<path d="M4 -5 L5 -10 M1 -6 L5 -5 L8 -7" stroke-width="1.2"/>'
         '<path d="M6 0 C8 0 9 2 8 4" stroke-width="1"/>'
         '<circle cx="-12" cy="14" r="2.6"/><circle cx="-5" cy="17" r="2.4"/><circle cx="1" cy="15" r="2.2"/>'
         '<circle cx="-12.5" cy="13.5" r=".8" fill="{c}" stroke="none"/>')
    return _g(b, x, y, s, c)

def carrot(x, y, s, c):
    b = ('<path d="M-16 4 C-8 -2 6 -4 12 -2 C14 -1 14 2 12 3 C6 5 -8 7 -16 4 Z"/>'
         '<path d="M-6 0 L-5 2 M0 -1 L1 1.5 M5 -2 L6 1" stroke-width="1"/>'
         '<path d="M13 0 C17 -3 20 -6 24 -6 M13 0 C18 0 21 1 25 0 M13 1 C17 3 20 6 23 8" stroke-width="1.1"/>'
         '<path d="M20 -4 L21 -7 M21 1 L23 -1 M20 5 L22 4" stroke-width=".8"/>')
    return _g(b, x, y, s, c)

def grain_bowl(x, y, s, c):
    # deep bowl heaped with grains, rice-grain marks (ref: 'root veg & wholegrains')
    grains = ''.join(f'<path d="M{gx} {gy} l1.6 -.6" stroke-width="1.2"/>' for gx, gy in
                     [(-10,-6),(-6,-9),(-2,-11),(3,-10),(7,-8),(-8,-2),(-4,-5),(0,-7),(5,-4),(9,-3),(-1,-2),(-12,-2),(2,-14),(-6,-13),(6,-12)])
    b = ('<path d="M-15 -1 C-15 12 15 12 15 -1"/><path d="M-15 -1 C-12 -3 12 -3 15 -1" stroke-width="1.2"/>'
         '<path d="M-13 -2 C-12 -12 -4 -17 1 -17 C8 -17 13 -11 13 -2" stroke-width="1.3"/>' + grains +
         '<path d="M-6 9 C-6 12 6 12 6 9" stroke-width="1.3"/>'
         '<circle cx="-18" cy="-9" r="1.4" fill="{c}" stroke="none"/><circle cx="-20" cy="-4" r="1"/>')
    return _g(b, x, y, s, c)

def fish(x, y, s, c):
    # curved fish with tail, gill line, a dot eye and a scale band (ref: 'protein')
    b = ('<path d="M-18 -6 C-14 8 6 12 16 2 C12 -2 2 -2 -4 -5 C-10 -8 -15 -9 -18 -6 Z"/>'
         '<path d="M16 2 L24 -6 L22 2 L25 8 Z" fill="{c}" stroke-width="1.1"/>'
         '<path d="M-11 -6 C-9 -2 -9 1 -11 4" stroke-width="1.1"/>'
         '<circle cx="-14.5" cy="-4.5" r="1" fill="{c}" stroke="none"/>'
         '<path d="M-4 1 C0 3 5 3 9 2" stroke-width="1"/><path d="M-1 1.5 l1 1.5 M3 2.2 l1 1.4 M6.5 2.2 l1 1.2" stroke-width=".8"/>')
    return _g(b, x, y, s, c)

def almonds(x, y, s, c):
    one = '<path d="M0 -5 C3 -3 3.5 2 0 5 C-3.5 2 -3 -3 0 -5 Z" fill="{c}" stroke-width=".8"/><path d="M0 -3 C.8 -1 .8 1 0 3" stroke="#FFFFFF" stroke-width=".6"/>'
    b = (f'<g transform="translate(-5 0) rotate(-25)">{one}</g><g transform="translate(4 -3) rotate(20)">{one}</g>'
         f'<g transform="translate(1 6) rotate(80)">{one}</g>')
    return _g(b, x, y, s, c)

def egg_half(x, y, s, c):
    b = ('<path d="M-8 0 C-8 -7 -4 -11 0 -11 C4 -11 8 -7 8 0 C8 6 4 9 0 9 C-4 9 -8 6 -8 0 Z"/>'
         '<circle cx="0" cy="1" r="4" fill="{c}" stroke="none"/><path d="M-6 -6 C-5 -8 -3 -9 -2 -9" stroke-width=".8"/>')
    return _g(b, x, y, s, c)

# side-note icons (svg, 28x28)
def _icon(body, c):
    return (f'<svg viewBox="-14 -14 28 28" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="{c}" stroke-width="1.4" '
            f'stroke-linecap="round" stroke-linejoin="round">{body.replace("{c}", c)}</g></svg>')

def fats_icon(c):
    # avocado half with stone + olive-oil bottle
    return _icon('<path d="M-6 12 C-12 12 -13 5 -11 0 C-9 -4 -8 -8 -5 -9 C-2 -9 -1 -5 0 0 C2 5 1 12 -6 12 Z"/>'
                 '<circle cx="-5.5" cy="4" r="3" fill="{c}" stroke="none"/>'
                 '<path d="M6 -12 H9 V-8 C11 -6 12 -4 12 -1 V12 H3 V-1 C3 -4 4 -6 6 -8 Z"/><path d="M3 3 C6 2 9 4 12 3" stroke-width="1"/>', c)

def drink_icon(c):
    # tea cup with steam (ref: 'drinks')
    return _icon('<path d="M-10 -3 H6 V3 C6 8 2 11 -2 11 C-6 11 -10 8 -10 3 Z"/><path d="M6 -1 C10 -1 11 4 6 5"/>'
                 '<path d="M-6 -7 C-8 -9 -4 -10 -6 -13 M-1 -7 C-3 -9 1 -10 -1 -13" stroke-width="1.1"/><path d="M-12 13 H8" stroke-width="1.1"/>', c)

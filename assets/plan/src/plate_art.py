"""Balance-plate drawing for the Nuvo plan v4 (after David's 'Balance Plate' reference: one circle,
dotted dividers, hand-drawn line icons, labels curving around the rim). Original SVG, opaque colours."""
import math
from plate_icons2 import leafy_greens, tomatoes, carrot, grain_bowl, fish, almonds, egg_half
INK = '#3B2A20'

def _pt(cx, cy, r, deg):
    return cx + r * math.cos(math.radians(deg)), cy + r * math.sin(math.radians(deg))

def _arc(cx, cy, r, a0, a1):
    x0, y0 = _pt(cx, cy, r, a0); x1, y1 = _pt(cx, cy, r, a1)
    large = 1 if (a1 - a0) % 360 > 180 else 0
    return f'M{x0:.2f},{y0:.2f} A{r},{r} 0 {large} 1 {x1:.2f},{y1:.2f}'

def _arc_rev(cx, cy, r, a0, a1):
    # from a1 back to a0 (counter-clockwise), so text on the bottom half reads upright
    x0, y0 = _pt(cx, cy, r, a1); x1, y1 = _pt(cx, cy, r, a0)
    large = 1 if (a1 - a0) % 360 > 180 else 0
    return f'M{x0:.2f},{y0:.2f} A{r},{r} 0 {large} 0 {x1:.2f},{y1:.2f}'

S = 'fill="none" stroke="{c}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"'

def icon_leaf(x, y, s=1, c=INK):
    st = S.format(c=c)
    return (f'<g transform="translate({x},{y}) scale({s})" {st}>'
            '<path d="M0 22 C-12 14 -13 -4 -2 -16 C2 -20 6 -21 8 -20 C14 -10 13 8 0 22 Z"/>'
            '<path d="M0 22 C1 8 2 -4 6 -16"/><path d="M1 8 L-6 2 M2 0 L-5 -6 M4 -8 L-1 -13 M1.5 6 L8 0 M3 -3 L9 -8"/>'
            '<path d="M-14 4 C-20 2 -21 -4 -18 -8 C-14 -6 -13 -1 -14 4 Z"/></g>')

def icon_tomato(x, y, s=1, c=INK):
    st = S.format(c=c)
    return (f'<g transform="translate({x},{y}) scale({s})" {st}>'
            '<path d="M-9 -2 C-9 -10 9 -10 9 -2 C9 7 -9 7 -9 -2 Z"/>'
            '<path d="M0 -8 L0 -13 M-5 -9 L0 -7 L5 -9 M-3 -6 L0 -7 L3 -5"/></g>'
            f'<g {st}><circle cx="{x+13}" cy="{y+6}" r="2.6"/><circle cx="{x+19}" cy="{y+9}" r="2.2"/><circle cx="{x+15}" cy="{y+12}" r="2"/></g>')

def icon_bowl(x, y, s=1, c=INK):
    st = S.format(c=c)
    dots = ''.join(f'<circle cx="{dx}" cy="{dy}" r=".55" fill="{c}" stroke="none"/>' for dx, dy in [(-6,-6),(-2,-8),(3,-7),(7,-5),(-4,-3),(1,-4),(5,-2),(-8,-2)])
    return (f'<g transform="translate({x},{y}) scale({s})" {st}>'
            '<path d="M-12 0 C-12 9 12 9 12 0 Z"/><path d="M-10 0 C-10 -10 10 -10 10 0"/>'
            f'{dots}<path d="M-4 8 L-5 11 L5 11 L4 8"/></g>')

def icon_bread(x, y, s=1, c=INK):
    st = S.format(c=c)
    return (f'<g transform="translate({x},{y}) scale({s})" {st}>'
            '<path d="M-9 10 L-9 -3 C-13 -4 -13 -12 -6 -12 L6 -12 C13 -12 13 -4 9 -3 L9 10 Z"/>'
            '<path d="M-4 -4 L-2 -2 M2 0 L4 2 M-3 4 L-1 6 M3 -6 L5 -4"/></g>')

def icon_fish(x, y, s=1, c=INK):
    st = S.format(c=c)
    return (f'<g transform="translate({x},{y}) scale({s})" {st}>'
            '<path d="M-14 0 C-8 -9 6 -9 11 0 C6 9 -8 9 -14 0 Z"/><path d="M11 0 L18 -6 L17 6 Z"/>'
            '<circle cx="-8" cy="-1.5" r=".9" fill="{c}" stroke="none"/><path d="M-3 -5 C-1 -1 -1 1 -3 5 M2 -5 C4 -1 4 1 2 5"/></g>'.replace('{c}', c))

def icon_egg(x, y, s=1, c=INK):
    st = S.format(c=c)
    return (f'<g transform="translate({x},{y}) scale({s})" {st}>'
            '<path d="M0 -10 C-6 -10 -8 0 -8 3 C-8 8 -4 11 0 11 C4 11 8 8 8 3 C8 0 6 -10 0 -10 Z"/>'
            '<circle cx="0" cy="3" r="3.6"/></g>')

def icon_bottle(c=INK):
    st = S.format(c=c)
    return (f'<svg viewBox="-14 -14 28 28" xmlns="http://www.w3.org/2000/svg"><g {st}>'
            '<path d="M-2 -12 H2 V-7 C5 -5 6 -2 6 1 V11 H-6 V1 C-6 -2 -5 -5 -2 -7 Z"/><path d="M-6 2 H6"/>'
            '<path d="M9 4 C14 4 14 11 9 11 C6 11 6 6 9 4 Z"/></g></svg>')

def icon_glass(c=INK):
    st = S.format(c=c)
    return (f'<svg viewBox="-14 -14 28 28" xmlns="http://www.w3.org/2000/svg"><g {st}>'
            '<path d="M-7 -11 H7 L5 11 H-5 Z"/><path d="M-6 -3 C-3 -1 3 -5 6 -3"/>'
            '<path d="M10 -9 C12 -6 12 -4 10 -3 C8 -4 8 -6 10 -9 Z"/></g></svg>')

def plate(parts, size=220, ink=INK, blob='#F1EBE3', dim='#85705F', font='Inter', icon_ink=None):
    icon_ink = icon_ink or ink
    """parts: [(label, portion, share, kind)] in order, starting at the top-left (-180 deg)."""
    W = size; cx = cy = W / 2; r = W * 0.32; rim = W * 0.385; tr = W * 0.405
    o = [f'<svg viewBox="0 0 {W} {W}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="{font}" style="font-variant-numeric:lining-nums">']
    # soft organic shape behind the plate (opaque)
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r:.1f}" fill="{blob}"/>')
    a = -180
    defs = []
    for i, (label, portion, share, kind) in enumerate(parts):
        b = a + share * 360; mid = (a + b) / 2
        x, y = _pt(cx, cy, r, a)
        o.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.2f}" y2="{y:.2f}" stroke="{ink}" stroke-width=".8" stroke-dasharray="1.2 2.2"/>')
        # rim arc with a gap for the label
        half = (len(label) * W * 0.0215) / (2 * math.pi * tr) * 360 / 2 + 3
        o.append(f'<path d="{_arc(cx, cy, rim, a + 3, mid - half)}" fill="none" stroke="{ink}" stroke-width="1"/>')
        o.append(f'<path d="{_arc(cx, cy, rim, mid + half, b - 3)}" fill="none" stroke="{ink}" stroke-width="1"/>')
        pid = f'lab{i}'
        bottom = 0 < (mid % 360) < 180
        if bottom:
            defs.append(f'<path id="{pid}" d="{_arc_rev(cx, cy, tr + 4.5, mid - 60, mid + 60)}"/>')
        else:
            defs.append(f'<path id="{pid}" d="{_arc(cx, cy, tr - 1.5, mid - 60, mid + 60)}"/>')
        o.append(f'<text font-size="{W*0.037:.1f}" font-weight="600" letter-spacing="{W*0.008:.1f}" fill="{ink}"><textPath href="#{pid}" startOffset="50%" text-anchor="middle">{label.upper()}</textPath></text>')
        # icons + portion inside the wedge
        # each group is centred on its section's visual centre (half: straight up; quarters: 45 deg down)
        if kind == 'veg':
            gx, gy = cx, cy - r * 0.55
            o.append(icon_leaf(gx - 12, gy, .9, icon_ink) + icon_tomato(gx + 12, gy - 3, .9, icon_ink))
            px, py = gx, cy - 8
        elif kind == 'grain':
            gx, gy = cx + r * 0.42, cy + r * 0.40
            o.append(icon_bowl(gx - 7, gy - 6, .9, icon_ink) + icon_bread(gx + 13, gy - 7, .65, icon_ink))
            px, py = gx + 2, gy + 14
        else:
            gx, gy = cx - r * 0.42, cy + r * 0.40
            o.append(icon_fish(gx + 6, gy - 6, .85, icon_ink) + icon_egg(gx - 15, gy - 6, .75, icon_ink))
            px, py = gx, gy + 14
        o.append(f'<text x="{px:.1f}" y="{py:.1f}" font-size="{W*0.04:.1f}" fill="{dim}" text-anchor="middle">{portion}</text>')
        a = b
    o.insert(1, '<defs>' + ''.join(defs) + '</defs>')
    o.append('</svg>')
    return ''.join(o)

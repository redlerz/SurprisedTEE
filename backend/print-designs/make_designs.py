"""Starter SURPRISE tee print files. Typographic / geometric only. Canvas 4500x5400 (transparent)."""
import math, os, sys
import cairosvg
from PIL import Image

W, H = 4500, 5400
CX = W // 2
HERE = os.path.dirname(os.path.abspath(__file__))

def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{body}</svg>'

def star(cx, cy, r_out, r_in, n, rot=-90, fill='#000'):
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180 / n)
        pts.append(f'{cx + r*math.cos(a):.1f},{cy + r*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{fill}"/>'

D = {}

# 1. quiet-horizon (sand tee) - one thin line, one small sun
INK = '#1C1C1C'
D['quiet-horizon'] = svg(f'''
<circle cx="{CX}" cy="1650" r="330" fill="{INK}"/>
<rect x="{CX-1800}" y="2050" width="3600" height="34" fill="{INK}"/>
''')

# 2. soft-block (pink tee) - two soft overlapping blocks
D['soft-block'] = svg(f'''
<rect x="{CX-1250}" y="1100" width="1700" height="2000" rx="260" fill="#FBF3E6"/>
<rect x="{CX-200}" y="1700" width="1700" height="2000" rx="260" fill="#D9C7A3" fill-opacity="0.95"/>
''')

# 3. retro-sun (sand tee) - striped sunset half-disc
def retro_sun():
    cx, cy, r = CX, 2500, 1500
    cols = ['#F2B705', '#F29A05', '#E8590C', '#C92A2A']
    h = r / len(cols)
    cuts = [(cy + 60, 70), (cy + 330, 110), (cy + 640, 170), (cy + 1000, 250)]
    p = [f'<defs><clipPath id="d"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath></defs><g clip-path="url(#d)">']
    for i, c in enumerate(cols):
        p.append(f'<rect x="{cx-r}" y="{cy - r + i*h:.0f}" width="{2*r}" height="{h+2:.0f}" fill="{c}"/>')
    y = cy
    for cy0, ch in cuts + [(cy + r + 10, 0)]:
        if cy0 > y:
            p.append(f'<rect x="{cx-r}" y="{y}" width="{2*r}" height="{cy0-y}" fill="#C92A2A"/>')
        y = cy0 + ch
    p.append('</g>')
    return svg(''.join(p))
D['retro-sun'] = retro_sun()

# 4. neon-grid (black tee) - synthwave perspective grid
def neon_grid():
    horizon, bottom = 2100, 3900
    left, right = 600, 3900
    p = ['<g stroke="#FF4FA3" stroke-width="22" stroke-linecap="round" fill="none">']
    # sun
    p.append(f'<circle cx="{CX}" cy="1300" r="600" fill="#FF4FA3" stroke="none"/>')
    p.append(f'<rect x="{CX-700}" y="1180" width="1400" height="40" fill="#1E1E1E" stroke="none"/>')
    p.append(f'<rect x="{CX-700}" y="1340" width="1400" height="60" fill="#1E1E1E" stroke="none"/>')
    p.append(f'<rect x="{CX-700}" y="1520" width="1400" height="90" fill="#1E1E1E" stroke="none"/>')
    p.append(f'<line x1="{left-200}" y1="{horizon}" x2="{right+200}" y2="{horizon}"/>')
    n = 9
    for i in range(n + 1):
        t = i / n
        xb = left - 500 + t * (right - left + 1000)
        xt = CX + (xb - CX) * 0.22
        p.append(f'<line x1="{xt:.0f}" y1="{horizon}" x2="{xb:.0f}" y2="{bottom}"/>')
    ys = [horizon + (bottom - horizon) * (k / 6) ** 1.8 for k in range(1, 7)]
    for y in ys:
        p.append(f'<line x1="{left-420}" y1="{y:.0f}" x2="{right+420}" y2="{y:.0f}"/>')
    p.append('</g>')
    return svg(''.join(p))
D['neon-grid'] = neon_grid()

# 5. pun-club (white tee) - small pun
D['pun-club'] = svg(f'''
<text x="{CX}" y="1750" text-anchor="middle" font-family="Fraunces" font-style="italic" font-weight="700" font-size="400" fill="#161616">Pun intended.</text>
<text x="{CX}" y="2100" text-anchor="middle" font-family="Space Mono" font-size="150" letter-spacing="30" fill="#161616" fill-opacity="0.75">(SORRY. NOT SORRY.)</text>
''')

# 6. birthday-burst (black tee) - starburst + confetti
def burst():
    p = [star(CX, 2300, 1700, 1320, 20, fill='#E63946')]
    p.append(star(CX, 2300, 1380, 1100, 20, fill='#FFC93C'))
    p.append(f'<text x="{CX}" y="2170" text-anchor="middle" font-family="Anton" font-size="470" fill="#161616" letter-spacing="10">IT’S YOUR</text>')
    p.append(f'<text x="{CX}" y="2640" text-anchor="middle" font-family="Anton" font-size="560" fill="#E63946" letter-spacing="10">DAY!</text>')
    conf = [(800,1000,'c','#FFC93C'),(3700,900,'s','#E63946'),(500,2100,'s','#FFC93C'),(4000,2400,'c','#E63946'),(950,3750,'c','#E63946'),(3600,3800,'s','#FFC93C'),(2250,4350,'c','#FFC93C'),(1500,4250,'s','#E63946'),(3050,4300,'s','#F7F4EF'),(1400,700,'c','#F7F4EF')]
    for x, y, k, c in conf:
        if k == 'c': p.append(f'<circle cx="{x}" cy="{y}" r="70" fill="{c}"/>')
        else: p.append(f'<rect x="{x-60}" y="{y-60}" width="120" height="120" fill="{c}" transform="rotate(30 {x} {y})"/>')
    return svg(''.join(p))
D['birthday-burst'] = burst()

# 7. animal-wink (forest tee) - geometric cat, one eye winking
def cat():
    S = '#E9DDBF'
    p = [f'<g fill="none" stroke="{S}" stroke-width="64" stroke-linejoin="round" stroke-linecap="round">']
    p.append(f'<circle cx="{CX}" cy="2500" r="1100"/>')
    p.append(f'<polyline points="{CX-1000},1900 {CX-1050},1050 {CX-350},1480"/>')
    p.append(f'<polyline points="{CX+1000},1900 {CX+1050},1050 {CX+350},1480"/>')
    p.append(f'<path d="M {CX-640} 2350 Q {CX-440} 2150 {CX-240} 2350"/>')   # wink arc
    p.append('</g>')
    p.append(f'<circle cx="{CX+440}" cy="2310" r="105" fill="{S}"/>')
    p.append(f'<polygon points="{CX-130},2620 {CX+130},2620 {CX},2760" fill="{S}"/>')
    p.append(f'<g stroke="{S}" stroke-width="44" stroke-linecap="round">')
    for dx in (-1, 1):
        p.append(f'<line x1="{CX+dx*520}" y1="2680" x2="{CX+dx*1500}" y2="2600"/>')
        p.append(f'<line x1="{CX+dx*520}" y1="2790" x2="{CX+dx*1500}" y2="2860"/>')
    p.append('</g>')
    p.append(f'<path d="M {CX-260} 2900 Q {CX} 3080 {CX+260} 2900" fill="none" stroke="{S}" stroke-width="52" stroke-linecap="round"/>')
    return svg(''.join(p))
D['animal-wink'] = cat()

# 8. sport-stripe (navy tee) - varsity numeral + stripes
D['sport-stripe'] = svg(f'''
<text x="{CX}" y="2450" text-anchor="middle" font-family="Archivo Black" font-size="1900" fill="none" stroke="#F7F4EF" stroke-width="60" stroke-linejoin="round">84</text>
<rect x="{CX-1400}" y="2750" width="2800" height="110" fill="#E63946"/>
<rect x="{CX-1400}" y="2940" width="2800" height="110" fill="#F7F4EF"/>
<rect x="{CX-1400}" y="3130" width="2800" height="110" fill="#E63946"/>
<text x="{CX}" y="3560" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="190" letter-spacing="70" fill="#F7F4EF">ATHLETIC DEPT.</text>
''')

# 9. big-type (black tee) - one huge word
D['big-type'] = svg(f'''
<text x="{CX}" y="2500" text-anchor="middle" font-family="Anton" font-size="1250" fill="#F7F4EF" textLength="3500" lengthAdjust="spacingAndGlyphs">MAYBE.</text>
''')

# 10. thanks-note (white tee) - small thank-you
D['thanks-note'] = svg(f'''
<text x="{CX}" y="1800" text-anchor="middle" font-family="Fraunces" font-style="italic" font-weight="500" font-size="520" fill="#161616">thank you,</text>
<text x="{CX}" y="2300" text-anchor="middle" font-family="Fraunces" font-style="italic" font-weight="500" font-size="520" fill="#161616">truly.</text>
''')

# 11. holiday-star (white tee) - big star + little stars
def holiday():
    p = [star(CX, 2300, 1500, 560, 8, fill='#C0392B'), star(CX, 2300, 820, 300, 8, fill='#E0A100')]
    for x, y, r, c in [(850, 1150, 190, '#1E5B47'), (3650, 1150, 190, '#1E5B47'), (700, 3500, 240, '#E0A100'), (3800, 3500, 240, '#E0A100'), (2250, 4100, 190, '#1E5B47')]:
        p.append(star(x, y, r, r * 0.4, 5, fill=c))
    return svg(''.join(p))
D['holiday-star'] = holiday()

# 12. navy-line (navy tee) - rule + small spaced type
D['navy-line'] = svg(f'''
<rect x="{CX-1500}" y="1700" width="3000" height="22" fill="#F7F4EF"/>
<text x="{CX}" y="2090" text-anchor="middle" font-family="Space Grotesk" font-weight="500" font-size="250" letter-spacing="120" fill="#F7F4EF">STAY CURIOUS</text>
<rect x="{CX-1500}" y="2320" width="3000" height="22" fill="#F7F4EF"/>
''')

if __name__ == '__main__':
    only = sys.argv[1:] 
    for k, s in D.items():
        if only and k not in only: continue
        open(f'{HERE}/svg/{k}.svg', 'w').write(s)
        out = f'{HERE}/png/{k}.png'
        cairosvg.svg2png(bytestring=s.encode(), write_to=out, output_width=W, output_height=H)
        im = Image.open(out).convert('RGBA'); im.save(out, dpi=(300, 300), optimize=True)
        print(k, os.path.getsize(out) // 1024, 'KB', im.size)

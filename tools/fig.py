# Draws simple two-frame figure illustrations as SVG, same 3:2 frame as the photos.
import sys
out=sys.argv[1]
INK='#2b2f22'; FAR='#9aa08a'; ACC='#e2621b'
def fig(p, hi=()):
    # p: dict of joints; far-side limbs drawn first and lighter
    s=[]
    def L(pts,c,w=10):
        d=' '.join(f'{x},{y}' for x,y in pts)
        s.append(f'<polyline points="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
    col=lambda n,base: ACC if n in hi else base
    L([p['hip'],p['k2'],p['f2']],col('leg2',FAR)); L([p['sh'],p['e2'],p['h2']],col('arm2',FAR))
    L([p['sh'],p['hip']],INK,13)
    L([p['hip'],p['k1'],p['f1']],col('leg1',INK)); L([p['sh'],p['e1'],p['h1']],col('arm1',INK))
    hx,hy=p['head']; s.append(f'<circle cx="{hx}" cy="{hy}" r="12" fill="{INK}"/>')
    return ''.join(s)
def svg(body,shadow=150):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">'
            f'<rect width="300" height="200" fill="#fbf8f1"/>'
            f'<rect y="184" width="300" height="16" fill="#e9e1cf"/>'
            f'<ellipse cx="{shadow}" cy="186" rx="55" ry="5" fill="#d8ceb7"/>{body}</svg>')
F={
'Burpees-0':(dict(head=(232,114),sh=(214,124),e1=(214,152),h1=(214,182),e2=(208,152),h2=(206,182),hip=(150,140),k1=(112,158),f1=(72,178),k2=(112,160),f2=(76,180)),(),150),
'Burpees-1':(dict(head=(150,40),sh=(150,58),e1=(160,32),h1=(166,10),e2=(140,32),h2=(134,10),hip=(150,106),k1=(158,134),f1=(154,164),k2=(144,136),f2=(142,166)),('arm1','arm2'),150),
'Jumping_Jacks-0':(dict(head=(150,52),sh=(150,72),e1=(160,98),h1=(164,122),e2=(140,98),h2=(136,122),hip=(150,120),k1=(155,152),f1=(156,182),k2=(145,152),f2=(144,182)),(),150),
'Jumping_Jacks-1':(dict(head=(150,52),sh=(150,72),e1=(176,46),h1=(192,20),e2=(124,46),h2=(108,20),hip=(150,120),k1=(170,150),f1=(186,182),k2=(130,150),f2=(114,182)),('arm1','arm2','leg1','leg2'),150),
'Fighting_Stance-0':(dict(head=(166,56),sh=(158,76),e1=(176,98),h1=(186,72),e2=(152,102),h2=(170,80),hip=(150,122),k1=(176,152),f1=(186,182),k2=(128,152),f2=(112,182)),(),150),
'Fighting_Stance-1':(dict(head=(170,56),sh=(162,76),e1=(200,76),h1=(236,72),e2=(156,102),h2=(174,80),hip=(152,122),k1=(178,152),f1=(188,182),k2=(130,152),f2=(114,182)),('arm1',),155),
'Palm_Strike-0':(dict(head=(166,56),sh=(158,76),e1=(176,98),h1=(186,72),e2=(152,102),h2=(170,80),hip=(150,122),k1=(176,152),f1=(186,182),k2=(128,152),f2=(112,182)),(),150),
'Palm_Strike-1':(dict(head=(172,58),sh=(166,78),e1=(178,100),h1=(186,74),e2=(200,74),h2=(236,64),hip=(156,122),k1=(180,152),f1=(188,182),k2=(134,154),f2=(118,182)),('arm2',),155),
'Technical_Stand-Up-0':(dict(head=(144,108),sh=(140,128),e1=(162,140),h1=(174,116),e2=(120,154),h2=(106,182),hip=(152,172),k1=(180,140),f1=(198,182),k2=(186,170),f2=(218,180)),(),150),
'Technical_Stand-Up-1':(dict(head=(168,74),sh=(156,92),e1=(176,102),h1=(190,82),e2=(128,138),h2=(110,182),hip=(136,128),k1=(166,146),f1=(166,182),k2=(102,152),f2=(70,180)),('leg2',),135),
}
for name,(p,hi,sh) in F.items():
    # palm strike: draw open hand as a short bar at the striking hand
    extra=''
    if name=='Palm_Strike-1': extra=f'<line x1="238" y1="52" x2="238" y2="76" stroke="{ACC}" stroke-width="7" stroke-linecap="round"/>'
    open(f'{out}/{name}.svg','w').write(svg(fig(p,hi)+extra,sh))

# v2 drawings
def dumb(x,y):
    return f'<rect x="{x-12}" y="{y-5}" width="24" height="10" rx="3" fill="{ACC}"/><rect x="{x-16}" y="{y-9}" width="6" height="18" rx="2" fill="{ACC}"/><rect x="{x+10}" y="{y-9}" width="6" height="18" rx="2" fill="{ACC}"/>'
G={
'High_Knees-0':(dict(head=(150,48),sh=(150,68),e1=(166,88),h1=(172,70),e2=(136,92),h2=(132,114),hip=(150,116),k1=(176,104),f1=(170,138),k2=(150,150),f2=(150,182)),('leg1',),150,''),
'High_Knees-1':(dict(head=(150,48),sh=(150,68),e1=(164,92),h1=(168,114),e2=(134,88),h2=(128,70),hip=(150,116),k1=(150,150),f1=(150,182),k2=(124,104),f2=(130,138)),('leg2',),150,''),
'Suitcase_Hold-0':(dict(head=(150,48),sh=(150,68),e1=(160,96),h1=(162,124),e2=(140,96),h2=(138,122),hip=(150,118),k1=(155,150),f1=(156,182),k2=(145,150),f2=(144,182)),('arm1',),150,'R'),
'Suitcase_Hold-1':(dict(head=(150,48),sh=(150,68),e1=(160,96),h1=(162,122),e2=(140,96),h2=(138,124),hip=(150,118),k1=(155,150),f1=(156,182),k2=(145,150),f2=(144,182)),('arm2',),150,'L'),
'Kegel-0':(dict(head=(62,160),sh=(84,166),e1=(108,174),h1=(132,178),e2=(108,176),h2=(132,180),hip=(150,172),k1=(184,134),f1=(212,180),k2=(180,136),f2=(206,181)),(),150,''),
'Kegel-1':(dict(head=(62,160),sh=(84,166),e1=(108,174),h1=(132,178),e2=(108,176),h2=(132,180),hip=(150,172),k1=(184,134),f1=(212,180),k2=(180,136),f2=(206,181)),(),150,'P'),
'Breathing-0':(dict(head=(56,164),sh=(78,170),e1=(100,176),h1=(122,178),e2=(100,177),h2=(122,180),hip=(150,172),k1=(195,174),f1=(240,176),k2=(195,175),f2=(240,178)),(),150,''),
'Breathing-1':(dict(head=(56,164),sh=(78,170),e1=(100,176),h1=(122,178),e2=(100,177),h2=(122,180),hip=(150,172),k1=(195,174),f1=(240,176),k2=(195,175),f2=(240,178)),(),150,'B'),
}
for name,(p,hi,sh,ex) in G.items():
    extra=''
    if ex=='R': extra=dumb(162,130)
    if ex=='L': extra=dumb(138,130)
    if ex=='P': extra=f'<circle cx="152" cy="176" r="11" fill="{ACC}" opacity=".85"/><text x="150" y="40" text-anchor="middle" font-family="sans-serif" font-size="18" fill="{INK}">Squeeze and lift</text>'
    if ex=='B': extra=f'<ellipse cx="112" cy="160" rx="22" ry="9" fill="{ACC}" opacity=".35"/><text x="150" y="40" text-anchor="middle" font-family="sans-serif" font-size="18" fill="{INK}">Breathe into the belly</text>'
    if name in ('Kegel-0','Breathing-0'): extra+=f'<text x="150" y="40" text-anchor="middle" font-family="sans-serif" font-size="18" fill="{INK}">Relax</text>'
    open(f'{out}/{name}.svg','w').write(svg(fig(p,hi)+extra,sh))

# v3 drawings
WALL=f'<rect x="214" y="20" width="10" height="164" fill="#d8ceb7"/>'
H={
'Knee_Push-Up-0':(dict(head=(228,110),sh=(206,122),e1=(208,152),h1=(210,182),e2=(204,152),h2=(206,182),hip=(150,156),k1=(110,180),f1=(76,160),k2=(112,181),f2=(80,163)),(),150,''),
'Knee_Push-Up-1':(dict(head=(230,152),sh=(206,162),e1=(184,146),h1=(210,182),e2=(182,148),h2=(206,182),hip=(150,172),k1=(110,180),f1=(76,160),k2=(112,181),f2=(80,163)),('arm1',),150,''),
'Single_Leg_Calf_Raise-0':(dict(head=(160,46),sh=(160,66),e1=(184,82),h1=(212,84),e2=(182,86),h2=(212,90),hip=(156,116),k1=(158,150),f1=(160,180),k2=(144,148),f2=(124,140)),(),155,'W0'),
'Single_Leg_Calf_Raise-1':(dict(head=(160,34),sh=(160,54),e1=(184,72),h1=(212,76),e2=(182,76),h2=(212,82),hip=(156,104),k1=(158,138),f1=(162,170),k2=(144,136),f2=(124,128)),('leg1',),155,'W1'),
}
for name,(p,hi,sh,ex) in H.items():
    extra=''
    if ex.startswith('W'): extra=WALL
    if ex=='W0': extra+=f'<line x1="160" y1="182" x2="178" y2="182" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
    if ex=='W1': extra+=f'<line x1="162" y1="172" x2="176" y2="182" stroke="{ACC}" stroke-width="8" stroke-linecap="round"/>'
    open(f'{out}/{name}.svg','w').write(svg(extra+fig(p,hi),sh))

# self-defence drills (v3)
ST=dict(head=(166,56),sh=(158,76),e1=(176,98),h1=(186,72),e2=(152,102),h2=(170,80),hip=(150,122),k1=(176,152),f1=(186,182),k2=(128,152),f2=(112,182))
def mod(**kw):
    d=dict(ST);d.update(kw);return d
T=f'font-family="sans-serif" font-size="16" fill="{INK}"'
K={
'Elbow_Strike-0':(ST,(),150,''),
'Elbow_Strike-1':(mod(head=(172,58),sh=(166,78),e2=(204,76),h2=(176,66),hip=(154,122)),('arm2',),155,''),
'Knee_Strike-0':(mod(e1=(190,84),h1=(214,72),e2=(184,90),h2=(210,78)),(),150,''),
'Knee_Strike-1':(mod(head=(176,60),sh=(166,80),e1=(194,86),h1=(214,96),e2=(188,92),h2=(210,102),hip=(152,124),k2=(188,108),f2=(170,146),k1=(158,154),f1=(156,182)),('leg2',),155,''),
'Push_Kick-0':(ST,(),150,''),
'Push_Kick-1':(mod(head=(146,54),sh=(144,74),e1=(162,92),h1=(170,68),e2=(140,98),h2=(156,76),hip=(146,122),k1=(190,112),f1=(236,104),k2=(140,152),f2=(136,182)),('leg1',),140,''),
'Shrimp-0':(dict(head=(60,164),sh=(82,170),e1=(102,150),h1=(118,132),e2=(100,152),h2=(116,134),hip=(150,172),k1=(184,136),f1=(206,180),k2=(180,138),f2=(204,181)),(),150,'Start on your back'),
'Shrimp-1':(dict(head=(56,150),sh=(78,160),e1=(104,146),h1=(128,136),e2=(100,150),h2=(124,140),hip=(116,174),k1=(152,150),f1=(186,180),k2=(150,156),f2=(196,182)),('leg1','leg2'),130,'Push off the foot, hips back'),
}
for name,(p,hi,sh,lab) in K.items():
    extra=f'<text x="150" y="36" text-anchor="middle" {T}>{lab}</text>' if lab else ''
    open(f'{out}/{name}.svg','w').write(svg(fig(p,hi)+extra,sh))

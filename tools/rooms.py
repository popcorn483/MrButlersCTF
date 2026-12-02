# room names for the replica's "you are in" captions: every room tag on the Level B1, 00 and 01 drawings, its name read from the
# drawing's own room schedule (the tags' text is often scrambled - rotated lettering - but each tag carries the room's area, and the
# schedule lists name, department and area), written out in full, with the storey's floor height and the room's extent where the
# drawing's colour fill gives one
import json, re, difflib, math
from rooms_sched import words
def letters(s): return re.sub(r'[^a-z0-9]', '', re.sub(r'\b\d+\b', ' ', re.sub(r'\b\d+\s*m(2|²)', ' ', s.lower())))   # (letters, and digits inside words: 2D, 3D, 6th; no sizes)
def clean_noisy(n):
    n = re.sub(r'\b(I ?D|S ?C|E ?D|E ?BD|ID\d*|ED\d*|IDB1-?\d*|EDB1-?\d*|ID_?B1\S*|ED-?B1\S*|L0[01]_\d+|LB1_\d+)\b', ' ', n)
    n = re.sub(r'\b\d+(m2|m²)?\b', ' ', n); n = re.sub(r'[\[\]\-]', ' ', n)
    return ' '.join(t for t in n.split() if len(t) > 1 or t == '&').strip()
def nums(n):
    v = [int(a) for a in re.findall(r'\b(\d{1,3})\b', n)]
    v += [int(a) for a in re.findall(r'(\d{2,3})m2', re.sub(r'(?<=\d) (?=[\dm])|(?<=m) (?=2)', '', n))]   # ('6 7 m 2', '67m2')
    return v
def tag_letters(name):   # the tag's own letters (scrambled rotated text keeps its letters in order, one by one)
    nl = letters(clean_noisy(name or ''))
    if len(nl) < 3: nl = re.sub(r'[^a-z]', '', re.sub(r'\b(I ?D|S ?C|E ?D)\b|\d+|m²|m2', ' ', name or '').lower())
    return nl
def pick(name, area, sched):
    """the schedule row for a tag, or None when it cannot be told for sure"""
    nl = tag_letters(name); areas = [area] if area else [a for a in nums(name or '') if 2 <= a <= 400]
    row, sc = best_row(name, area, sched)
    if row and sc >= 1.2 and len(nl) >= 4: return row
    if row and len(letters(row['name'])) >= 4 and letters(row['name']) in nl: return row   # ('Grp Rm Grp Rm Grp')
    # a few letters only: the room of exactly that size whose name has those letters in order - if there is just one such name
    def sub(sl): it = iter(sl); return all(c in it for c in nl)
    c = [r for r in sched if r['area'] is not None and any(abs(r['area'] - a) < 0.6 for a in areas) and sub(letters(r['name']))]
    if c and len(set(r['name'] for r in c)) == 1: return c[0]
    return None
def best_row(name, area, sched):
    nl = tag_letters(name); areas = [area] if area else [a for a in nums(name or '') if 2 <= a <= 400]
    best, bs = None, -1
    for s in sched:
        sl = letters(s['name'])
        if not sl: continue
        r = difflib.SequenceMatcher(None, nl, sl).ratio() if nl else 0
        it = iter(sl); sub = bool(nl) and all(c in it for c in nl)
        am = any(s['area'] is not None and abs(s['area'] - a) < 0.6 for a in areas)
        an = any(s['area'] is not None and abs(s['area'] - a) < 2.5 for a in areas)
        sc = r + (0.35 if sub else 0) + (0.5 if am else 0) + (0.15 if an else 0)
        if sc > bs: bs, best = sc, s
    return best, bs
def ties(name, area, sched, best, bs):   # the other schedule rows that fit as well (same name, other departments)
    out = []
    for s in sched:
        if s['name'] == best['name'] and s['dept'] != best['dept'] and (s['area'] is None or best['area'] is None or abs(s['area'] - best['area']) < 0.6): out.append(s['dept'])
    return sorted(set(out + [best['dept']]))
FULL = {   # the drawings' abbreviations, written out
    'Int. Room': 'Interview Room', 'Medic. Insp.': 'Medical Room', 'M. WC': 'Male WC', 'F. WC': 'Female WC', 'D. WC': 'Accessible WC', 'D.WC': 'Accessible WC',
    'V.WC': "Visitors' WC", 'Keybd. Rm': 'Keyboard Room', 'Comb. Ens. Prac': 'Ensemble Practice Room', 'Ens. Pract.': 'Ensemble Practice Room',
    'Ensemb. Pr': 'Ensemble Practice Room', 'Record. Rm': 'Recording Room', 'Inst. St.': 'Instrument Store', 'Inst. Store': 'Instrument Store',
    'Grp Rm': 'Group Room', 'Dining Furniture St.': 'Dining Furniture Store', 'Chair St.': 'Chair Store', 'Cld. St.': 'Cold Store',
    'Cl. Eq': 'Cleaning Equipment', 'Eq. St.': 'Equipment Store', 'M. Staff WC': 'Male Staff WC', 'F. Staff WC': 'Female Staff WC',
    'Set Prep St.': 'Set Store', 'Elect.': 'Electrical Cupboard', 'Cl. Office': "Cleaners' Office", 'Cl. St': "Cleaners' Store", 'Cl. Store': "Cleaners' Store",
    'Rec. Rm': 'Recording Room', 'Rec. Rm.': 'Recording Room', 'Sm. Store': 'Small Store', 'Sm. St': 'Small Store', 'Dark Rm': 'Darkroom',
    'Special Mat St': 'Special Materials Store', 'Gen. Store': 'General Store', 'Hygiene Rm': 'Hygiene Room', 'Hyg. Rm': 'Hygiene Room',
    'Foyer / Disp': 'Foyer and Display', 'Proj Store': 'Project Store', 'Tech.Room': "Technician's Room", 'Ex. St.': 'Exam Store',
    'Resource / Tech': "Resource and Technician's Room", 'HE Multipurpose': 'Home Economics Room', 'Computer graphics': 'Computer Graphics',
    'Chill Out': 'Chill-Out Room', 'System &amp; Design': 'Systems and Design', 'System & Design': 'Systems and Design', 'Cloaks': 'Cloakroom',
    'M. Changing': 'Male Changing Room', 'F. Changing': 'Female Changing Room', 'Dis. Ch.': 'Accessible Changing Room',
    'F. St. Ch.': 'Female Staff Changing', 'M. St. Ch.': 'Male Staff Changing', 'Ref. Rm': "Referees' Room", 'Sports Hall Eq. St.': 'Sports Hall Store',
    'Prot. Fl Cov': 'Floor Covering Store', 'Mat St': 'Mat Store', 'Gym Equip.': 'Gym Equipment Store', 'Shower Area': 'Showers',
    'External Eq. St.': 'Outdoor Equipment Store', 'Plant': 'Plant Room', 'Dining Furn/Storage Facility': 'Dining Furniture Store',
    'Sub Switch Room': 'Switch Room', 'Cl. Gen. Store': "Cleaners' Store", 'Admin Store': 'Admin Store', 'Plan Store': 'Plan Store', 'Systems Store': 'Systems Store',
    'Material Store': 'Material Store', 'Kiln Room': 'Kiln Room', 'Clay Store': 'Clay Store', 'Reprographics': 'Reprographics',
    '6th Form Annex': 'Sixth Form Annex', 'Multi Purpose Hall': 'Multi-Purpose Hall', 'Desk Store': 'Desk Store', 'Weights Area': 'Weights Area'}
DEPT = {'Mathematics': 'Maths', 'Technology and Design': 'Technology', 'Religious Education': 'RE', 'Art &amp; Design': 'Art', 'Art & Design': 'Art',
        'Home Economics': 'Home Economics', 'Learning Support': 'Learning Support', 'Business Studies': 'Business Studies', 'Geography': 'Geography',
        'History': 'History', 'Science': 'Science', 'ICT': 'ICT', 'English': 'English', 'Languages': 'Languages', 'Music': 'Music', 'Drama': 'Drama',
        'Physical Education': 'PE', 'Home Ec.': 'Home Economics'}
SKIP = re.compile(r'^(Circulation|Stair|.*\bLift|UFH\.?Manif|Elect\.?|Riser|Duct|Void|MF)$', re.I)
def display(name, dept):
    n = re.sub(r'\s+\d+\s*m2$', '', name.strip()); n = re.sub(r'\s+\d\d$', '', n).strip()   # (sizes and running numbers off)
    d = DEPT.get(dept, '')
    if n in FULL: n = FULL[n]
    elif n in ('Classroom', 'Gen. Class', 'Class', 'English') or re.match(r'^(Classroom|Gen\. Class)\b', n): n = (d + ' Classroom').strip() if d else 'Classroom'
    if n == 'Resource': n = (d + ' Resource Room').strip() if d else 'Resource Room'
    elif re.match(r'^Resource\b', n) and d: n = d + ' Resource Room'
    elif n == 'HOD': n = ('Head of ' + d + ("' Office" if d.endswith('s') else "'s Office")) if d else "Head of Department's Office"
    elif n in ('Office', 'Store') and d: n = d + ' ' + n
    elif re.match(r'^(Biology|Chemistry|Physics) Class$', n): n = n + 'room'
    elif re.match(r'^Manufacture Room$', n): n = 'Manufacture Room'
    elif n == 'Planning Room' and d: n = 'Design Planning Room'
    return n.replace('&amp;', '&')
def build(OUT, plans='/home/claude/plans'):
    sheets = [('L00', (0, 0), 0.0), ('L01', (192, 103), 4.15)]
    ph = [p for p in OUT['parts'] if p['id'] == 'ph'][0]
    def in_ph(x, z, y):
        L = [l for l in ph['levels'] if abs(l['y'] - y) < 0.01]
        return bool(L) and any(f[0] - 0.3 < x < f[2] + 0.3 and f[1] - 0.3 < z < f[3] + 0.3 for f in L[0]['floor'])
    rooms = []
    for sheet, off, y in sheets:
        S = json.load(open('%s/sched/%s.json' % (plans, sheet)))
        for t in json.load(open('%s/%s_tags.json' % (plans, sheet))):
            if not t.get('name') or not re.match(r'^(L0[01]|LB1|PH_0[01])_', t['code']): continue
            x = (t['x'] + off[0]) * 0.0508 - 133.99; z = (t['y'] + off[1]) * 0.0508 - 167.96
            row = pick(t['name'], t.get('area') if t.get('area') and 1 <= t['area'] <= 600 else None, S)
            tie = None
            if row:
                name, dept, area = row['name'], row['dept'], row['area'] or t.get('area')
                tl = ties(t['name'], t.get('area'), S, row, 0)
                if len(tl) > 1: tie = tl
            else:
                c = clean_noisy(t['name']); ok = len(letters(c)) >= 4 and len(re.findall(r'\b\w\b', t['name'])) <= 1
                if not ok: continue   # (scrambled and unmatched: better no caption than a wrong one)
                name, dept, area = c, '', t.get('area')
            if SKIP.match(name.strip()): continue
            fy = y
            if t['code'].startswith('PH_00'): fy = 2.81
            elif t['code'].startswith('PH_01'): fy = 7.58
            elif in_ph(x, z, 2.81 if y < 1 else 7.58): fy = 2.81 if y < 1 else 7.58
            bb = t.get('bbox'); box = None
            if bb:
                b = [(bb[0] + off[0]) * 0.0508 - 133.99, (bb[1] + off[1]) * 0.0508 - 167.96, (bb[2] + off[0]) * 0.0508 - 133.99, (bb[3] + off[1]) * 0.0508 - 167.96]
                ba = (b[2] - b[0]) * (b[3] - b[1])
                if area and ba >= 0.5 * area and ba <= 6 * area + 40: box = [round(v, 2) for v in b]
            rooms.append([round(x, 2), round(z, 2), fy, name, box, area or 30, dept, tie])
    # Level B1: its tags straight from the drawing's text (the room code, its name and area below it); names from its schedule
    S = json.load(open('%s/sched/B1.json' % plans)); W = words('%s/sched/B1_words.html' % plans)
    for w in W:
        if not re.match(r'^LB1_\d+$', w[4]): continue
        hgt = w[3] - w[1]
        near = sorted([v for v in W if v is not w and 0 < v[1] - w[1] < hgt * 4.2 and abs((v[0] + v[2]) / 2 - (w[0] + w[2]) / 2) < 35 and not re.match(r'^L(B1|00)_', v[4])], key=lambda v: (round(v[1]), v[0]))
        raw = ' '.join(v[4] for v in near)
        nm = ' '.join(v[4] for v in near if 'm²' not in v[4] and not re.match(r'^\[?\d+\]?$', v[4]))
        am = re.search(r'(\d+)\s*m²', raw); area = int(am.group(1)) if am else None
        row = pick(nm, area, S)
        name, dept = (row['name'], row['dept']) if row else (clean_noisy(nm), '')
        if not name or SKIP.match(name.strip()): continue
        x = (w[0] + w[2]) / 2 * 300 / 72 * 0.016933 - 133.99; z = (w[1] + w[3]) / 2 * 300 / 72 * 0.016933 - 167.96
        rooms.append([round(x, 2), round(z, 2), -4.15, name, None, area or 30, dept, None])
    # a name the schedule gives under more than one department (HOD, Resource, Classroom 67m2 ...): the department of the rooms round it
    for r in rooms:
        if not r[7]: continue
        votes = {}
        for q in rooms:
            if q is r or q[2] != r[2] or not q[6]: continue
            d = math.hypot(q[0] - r[0], q[1] - r[1])
            if d >= 18: continue
            qd = q[7] or [q[6]]
            for dd in qd:
                if dd in r[7]: votes[dd] = votes.get(dd, 0) + 1 / (d + 1) / len(qd)
        tot = sum(votes.values())
        # (the department only when the rooms round it make it clear; otherwise the plain name - never a wrong department)
        r[6] = max(votes, key=votes.get) if votes and votes[max(votes, key=votes.get)] >= 0.65 * tot else ''
    return [[r[0], r[1], r[2], display(r[3], r[6]), r[4], r[5]] for r in rooms]
if __name__ == '__main__':
    import sys
    s = open('/home/claude/mrbutlersctf/replica/data/school.js').read(); i = s.index('BC.SCHOOL = ') + 12; OUT, _ = json.JSONDecoder().raw_decode(s[i:])
    R = build(OUT)
    for r in R: print(r)
    print(len(R))

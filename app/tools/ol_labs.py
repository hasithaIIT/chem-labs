"""Builds the Ordinary Level Science section from the lab sheets in ol_labs_g10.py and ol_labs_g11.py.

Run from app/:  python3 tools/ol_labs.py
Writes: src/labs/ol/data/olNN.json (one per practical), src/catalogue/ordinary.ts (the list), src/rooms/ol-lab.json (the room).
Edit the lab sheets, not the generated files.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from ol_labs_g10 import G10
from ol_labs_g11 import G11
from ol_si import SI, COMMON, ROOM as ROOM_SI
from ol_textbook import NEW, PATCH, textbook_ref
from ol_textbook_si import SI_NEW

ROOT = os.path.join(os.path.dirname(__file__), '..')
# Practicals rewritten to follow the textbook activities replace the older versions with the same number.
_new = {l['n']: l for l in NEW}
LABS = sorted([_new.get(l['n'], l) for l in G10 + G11], key=lambda l: l['n'])
for l in LABS: l.update(PATCH.get(l['n'], {}))
SI.update(SI_NEW)

# Past O/L Science papers on e-thaksalawa (Ministry of Education), by examination year; "held" is the year it was sat when later.
PAPERS = {2015: (9069, None), 2016: (9067, None), 2017: (9065, None), 2018: (9059, None), 2019: (9056, None), 2020: (9053, None),
          2021: (9051, 2022), 2022: (9047, 2023), 2023: (48858, 2024), 2024: (48857, 2025)}
def past_for(lid):
    """Past questions tagged to this practical in tools/ol_past.json, newest first, each in our own words with a link to the official paper."""
    path = os.path.join(os.path.dirname(__file__), 'ol_past.json')
    rows = [r for r in (json.load(open(path)) if os.path.exists(path) else []) if r['lab'] == lid]
    key = lambda r: (-r['year'], r['paper'], [int(x) if x.isdigit() else x for x in re.findall(r'\d+|\D+', r['q'])])
    return [dict(year=r['year'], held=PAPERS[r['year']][1], paper=r['paper'], q=r['q'], essence=r['essence'], point=r['point'], essenceSi=r.get('essence_si'), pointSi=r.get('point_si'),
                 url='https://e-thaksalawa.moe.gov.lk/lcms/mod/resource/view.php?id=%d' % PAPERS[r['year']][0]) for r in sorted(rows, key=key)]

SOURCES = {
  10: [dict(title='Science syllabus, Grade 10 (revised for learning recovery)', publisher='National Institute of Education, Sri Lanka',
            url='https://nie.lk/pdffiles/lostrec/eLearningLostRecovers%20Science%20Gr%2010.pdf', note='The practical activities and which are teacher demonstrations.'),
       dict(title='Science Teacher’s Guide, Grade 10', publisher='National Institute of Education, Sri Lanka',
            url='https://nie.lk/pdffiles/tg/e10tim110.pdf', note='Materials and methods for each activity.')],
  11: [dict(title='Science syllabus, Grade 11 (revised for learning recovery)', publisher='National Institute of Education, Sri Lanka',
            url='https://nie.lk/pdffiles/lostrec/eLearningLostRecovers%20Science%20Gr%2011.pdf', note='The practical activities and which are teacher demonstrations.')],
}

ZONE_NAMES = {'bench': 'My bench', 'bio': 'Microscope and biology bench', 'phys': 'Physics and electricity bench', 'fume': 'Fume cupboard', 'table': 'Balance table'}
# How the work area reads in a sentence: "go to your bench", "go to the fume cupboard".
ZONE_WHERE = {'bench': 'your bench', 'bio': 'the microscope and biology bench', 'phys': 'the physics and electricity bench', 'fume': 'the fume cupboard', 'table': 'the balance table'}

def clothing(l):
    no_chem = 'This practical uses no harmful chemicals or heat, so they are not needed.'
    return [
      dict(id='coat', name='Lab coat', needed=True, why='A lab coat protects your clothes and skin.'),
      dict(id='goggles', name='Safety goggles', needed=l['goggles'], why='Goggles protect your eyes from splashes and hot material.' if l['goggles'] else no_chem),
      dict(id='gloves', name='Disposable gloves', needed=l['gloves'], why='Gloves protect your hands from harmful chemicals.' if l['gloves'] else no_chem),
      dict(id='ears', name='Ear defenders', needed=False, why='Only for noisy machines. The science lab is quiet.'),
    ]

def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:40]

def build(l):
    lid = 'ol%02d' % l['n']
    reads = any(s['read'] for s in l['steps'])
    eq = [dict(id=slug(n), name=n, needed=True, zone='app', why='') for n in l['app']] + \
         [dict(id=slug(n), name=n, needed=True, zone='chem', why='') for n in l['chem']] + \
         [dict(id=slug(n), name=n, needed=False, zone=z, why=w) for n, z, w in l['distract']]
    stores = sorted({e['zone'] for e in eq if e['needed']})
    demo_note = ['In school your teacher usually shows this one as a demonstration. Here you can do every step yourself.'] if l['demo'] else []
    points = ['Put on the right safety clothing at the entrance.', 'Collect what you need from the ' + ' and the '.join('apparatus store' if s == 'app' else 'chemical store' for s in stores) + '.'] + \
             [s['title'] + '.' for s in l['steps']] + ['Answer the questions, then clear up.']
    return dict(
      id=lid, number=l['n'], grade=l['grade'], area=l['area'], version=1, title=l['title'], shortTitle=l['short'], aim=l['aim'], demo=l['demo'],
      runtime='activity-v1', room='ol', zone=l['zone'], zoneName=ZONE_NAMES[l['zone']], zoneWhere=ZONE_WHERE[l['zone']],
      briefing=dict(pages=[
        dict(heading='Why we do it', title=l['short'], paras=l['why']),
        dict(heading='How it works', title='The science behind it', paras=l['how']),
        dict(heading='How you will do it', title='The method, step by step', paras=demo_note + ['Each step is also listed beside the bench as you work. Before most steps you will be asked to predict what will happen.'], points=points),
        dict(heading='What you will come out with', title='Your results and your skills', paras=['By the end of the practical you will have:'],
             points=l['learn'] + ['Your own record of what you saw at every step' + (', and the readings you took.' if reads else '.'),
                                  'A quiz score and a list of any technique mistakes. In exam mode both are shown only at the end.']),
      ]),
      references=[textbook_ref(l['n'])] + SOURCES[l['grade']],
      activeZones=['entry'] + stores + [l['zone']],
      lockText='Not needed for Practical %d. Everything you need is in the stores and at %s.' % (l['n'], ZONE_WHERE[l['zone']]),
      clothing=clothing(l), equipment=eq, vessels=l['vessels'], steps=l['steps'], questions=l['quiz'],
      si=si_block(l, None, stores, reads), past=past_for(lid),
    )

def si_block(l, b, stores, reads):
    """Sinhala for one lab (tools/ol_si.py). Missing pieces fall back to English in the app."""
    t = SI.get(l['n'])
    if not t: return None
    assert len(t['steps']) == len(l['steps']), 'Practical %d: %d Sinhala step titles for %d steps' % (l['n'], len(t['steps']), len(l['steps']))
    C = COMMON
    collect = C['collect']['both' if len(stores) > 1 else stores[0]]
    return dict(
      title=t['title'], shortTitle=t['short'], aim=t['aim'],
      zoneWhere=C['where'][l['zone']], zoneAt=C['whereAt'][l['zone']],
      lockText=C['lock'].format(n=l['n'], at=C['whereAt'][l['zone']]),
      steps=[dict(title=x) for x in t['steps']],
      # Goggles and gloves explain themselves when needed; otherwise say why they are not. The coat and ear defenders always use their own reason.
      clothing={k: dict(name=name, why=C['notNeeded'] if k in ('goggles', 'gloves') and not l[k] else why) for k, (name, why) in C['clothing'].items()},
      briefing=dict(pages=[
        dict(heading=C['headings'][0], title=t['short'], paras=t['why']),
        dict(heading=C['headings'][1], title=C['howTitle'], paras=t['how']),
        dict(heading=C['headings'][2], title=C['methodTitle'], paras=([C['demo']] if l['demo'] else []) + [C['methodIntro']],
             points=[C['wear'], collect] + [x + '.' for x in t['steps']] + [C['finish']]),
        dict(heading=C['headings'][3], title=C['outcomeTitle'], paras=[C['outcomeIntro']],
             points=t['learn'] + [C['recordReads'] if reads else C['record'], C['quiz']]),
      ]),
    )

def room(built):
    used = {}
    for b in built:
        for z in b['activeZones']:
            used.setdefault(z, []).append(b['number'])
    Z = lambda id, name, x, y, w, h, kind, about, items: dict(id=id, name=name, nameSi=ROOM_SI['zones'].get(id), x=x, y=y, w=w, h=h, kind=kind, about=about,
                                                         items=[dict(name=a, use=b) for a, b in items], practicals=sorted(set(used.get(id, []))))
    return dict(id='ol', subject='ol', title='School science lab', titleSi=ROOM_SI['title'], introSi=ROOM_SI['intro'], start='entry',
      intro='A school science lab for Grade 10 and Grade 11 practicals, laid out the way schools keep their apparatus and chemicals. Tap an area to see what is kept there and which practicals use it.',
      zones=[
        Z('demo', "Teacher's demonstration bench", 20, 20, 250, 70, 'work', 'The raised bench at the front where teachers show demonstrations to the whole class.',
          [('Demonstration stand', 'Holds apparatus up where everyone can see it.'), ('Safety screen', 'Stands between a reaction and the class.')]),
        Z('fume', 'Fume cupboard', 280, 20, 100, 70, 'work', 'An enclosed cupboard with a fan that carries harmful gases outside.',
          [('Extractor fan', 'Draws fumes away from you.'), ('Sliding glass front', 'Keep it lowered while you work.')]),
        Z('app', 'Apparatus store', 20, 100, 110, 120, 'store', 'Glassware and equipment, each kept in its own labelled place.',
          [('Test tubes, beakers and flasks', 'For mixing, heating and collecting.'), ('Bunsen burners, tripods and gauzes', 'For heating.'), ('Spring balances, stopwatches and metre rules', 'For physics measurements.')]),
        Z('bench', 'My bench', 140, 100, 130, 200, 'work', 'Your own working space, with a gas tap and a sink nearby.',
          [('Gas tap', 'Turn it off whenever the burner is not in use.'), ('Heat-proof mat', 'Protects the bench from hot apparatus.')]),
        Z('chem', 'Chemical store', 280, 100, 100, 120, 'store', 'Chemicals stored by type, never alphabetically, so that dangerous pairs are kept apart.',
          [('Labelled reagent bottles', 'Every bottle shows its name and hazards.'), ('Acid cabinet', 'Acids are kept low down, apart from alkalis.')]),
        Z('bio', 'Microscope and biology bench', 20, 230, 110, 110, 'work', 'Bench for microscopes, slides and plant and animal specimens.',
          [('Light microscopes', 'Carried with two hands: one on the arm, one under the base.'), ('Slides and cover slips', 'For preparing specimens.')]),
        Z('phys', 'Physics and electricity bench', 280, 230, 100, 110, 'work', 'Bench for circuits, forces, light and waves.',
          [('Dry cells and power supplies', 'Low-voltage sources for circuits.'), ('Ammeters and voltmeters', 'Measure current and voltage.'), ('Mirrors, lenses and screens', 'For optics practicals.')]),
        Z('table', 'Balance table', 140, 310, 130, 110, 'work', 'A steady table away from draughts, for accurate weighing.',
          [('Electronic balance', 'Weighs to a hundredth of a gram.'), ('Volumetric flasks', 'Make up solutions to an exact volume.')]),
        Z('sink', 'Sinks and wash area', 20, 350, 110, 70, 'work', 'For washing apparatus and your hands.',
          [('Sink with tap water', 'Wash glassware and hands here.'), ('Drying rack', 'Glassware is left upside down to drain.')]),
        Z('gas', 'Heating area', 280, 350, 100, 70, 'work', 'Water baths and hot plates for gentle heating.',
          [('Water bath', 'Heats flammable liquids safely, with no flame.'), ('Hot plate', 'Gentle, even heating.')]),
        Z('safety', 'Safety station', 20, 430, 110, 50, 'safety', 'Emergency equipment by the door.',
          [('Fire extinguisher and fire blanket', 'For small fires.'), ('Eye wash bottle', 'Rinse chemicals out of the eyes.'), ('First aid box', 'Treat minor injuries and report every accident.')]),
        Z('entry', 'Entrance · Safety clothing', 140, 430, 130, 50, 'safety', 'Put on the right safety clothing before you go to any work area.',
          [('Lab coats', 'Worn for every practical.'), ('Safety goggles', 'For chemicals and heating.'), ('Disposable gloves', 'For harmful chemicals.')]),
        Z('waste', 'Waste', 280, 430, 100, 50, 'store', 'Waste is sorted so it can be disposed of safely.',
          [('Glass waste bin', 'Broken glass only.'), ('Chemical waste bottles', 'Never pour metal salts down the sink.')]),
      ])

def main():
    built = [build(l) for l in LABS]
    out = os.path.join(ROOT, 'src/labs/ol/data'); os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.json'): os.remove(os.path.join(out, f))
    for b in built:
        with open(os.path.join(out, b['id'] + '.json'), 'w') as fh: json.dump(b, fh, indent=1, ensure_ascii=False); fh.write('\n')
    rows = ',\n'.join("  { id: %s, number: %d, grade: %d, area: %s, title: %s, titleSi: %s, demo: %s }" % (json.dumps(b['id']), b['number'], b['grade'], json.dumps(b['area']), json.dumps(b['title'], ensure_ascii=False), json.dumps((b['si'] or {}).get('title'), ensure_ascii=False), 'true' if b['demo'] else 'false') for b in built)
    ts = '''// Generated by tools/ol_labs.py from the lab sheets in tools/ol_labs_g10.py, tools/ol_labs_g11.py and tools/ol_textbook.py. Do not edit by hand.
import type { Reference } from '../toolkit/briefing';

/** One Ordinary Level Science practical. Every one is playable, on the activity-v1 runtime. */
export interface OlEntry { id: string; number: number; grade: 10 | 11; area: 'Biology' | 'Chemistry' | 'Physics'; title: string; titleSi: string | null; demo: boolean; status: 'ready' }

export const OL: OlEntry[] = ([
%s
] as Omit<OlEntry, 'status'>[]).map((e) => ({ ...e, status: 'ready' as const }));

export const OL_SOURCES: Reference[] = %s;
''' % (rows, json.dumps(SOURCES[10] + SOURCES[11], indent=2, ensure_ascii=False))
    with open(os.path.join(ROOT, 'src/catalogue/ordinary.ts'), 'w') as fh: fh.write(ts)
    with open(os.path.join(ROOT, 'src/rooms/ol-lab.json'), 'w') as fh: json.dump(room(built), fh, indent=2, ensure_ascii=False); fh.write('\n')
    print('built', len(built), 'labs')

main()

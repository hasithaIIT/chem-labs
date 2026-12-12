# Lab data format

Each practical is a data pack, `app/src/labs/<id>/lab.json`, played by a runtime module. Labs of the same kind share a runtime: Practicals 14, 19, 20, 36, 44 and 45 are all titrations and will reuse the same pieces. Adding a lab should mostly mean writing its JSON and its reactions, not new code.

## Top-level fields

| Field | Meaning |
|---|---|
| `id`, `number` | `p19`, `19`. The id is also the URL hash (`#lab-p19`) and the backend lab id. |
| `title`, `shortTitle`, `aim`, `unit` | Shown in the catalogue and the lab header. `title` matches the NIE handbook. |
| `runtime` | Which runtime plays it, e.g. `titration-redox-v1`. |
| `version` | Bump when the data changes, so saved in-progress attempts can be migrated or reset. |
| `constants` | Numbers the chemistry uses: concentrations, molar masses, volumes, tolerances. |
| `colours` | Reagent and solution colours as `#rrggbb`. Real colours, not decoration. |
| `zones` | Lab map zones: `id`, `name`, position and size on the 400 × 500 map, optional `lock` text for zones not used in this practical. |
| `glassware`, `chemicals` | Items on the shelves. `needed: false` items are distractors: picking one explains it is not needed. Chemicals carry `colour`, `amberBottle`, `solid`. |
| `washable` | Items that must be washed before use. |
| `briefing` | Pages shown before the hands-on part and from the Overview button: `heading` ("Why we do it", "How it works", "How you will do it", "What you will come out with"), `title`, `paras`, optional `points` and `figure` (a diagram name from `app/src/toolkit/briefing.ts`). |
| `references` | Documents the lab is based on: `title`, `publisher`, `url` (https only), optional `note`. Shown as links at the end of the briefing. |
| `steps` | The procedure, in order: `phase`, `title`, `zone`, `done` (a condition), `why` (the explanation shown on tap and in timers). |
| `calculation` | Questions the student answers at the end: `label`, `unit`, `placeholder`, `check` (a named marking rule in the runtime), `tolerance`. |

## Conditions

A step's `done` is data, evaluated against the lab state by `app/src/engine/conditions.ts`:

```json
{ "path": "bal.m1", "op": "notNull" }
{ "path": "vf.mixed", "op": "gte", "value": 10 }
{ "all": [ { "path": "bu.filled" }, { "not": { "path": "funnelAt", "op": "eq", "value": "burette" } } ] }
{ "fn": "concordant" }
```

Ops: `truthy` (default), `notNull`, `eq`, `gt`, `gte`, `lt`. `fn` names a check the runtime provides when a rule is too specific for the data, such as "two accurate titres within 0.10 cm³".

## Runtime contract

A runtime exports `mount(root, data, ctx)` and returns `{ unmount }`. The shell passes:

- `ctx.saved`: the last saved state, to resume an attempt.
- `ctx.save(state)`: called every few seconds and on exit.
- `ctx.finish(result)`: called once the calculation is checked. The shell stores it on the device and sends it to the backend.
- `ctx.exit()`: back to the catalogue.

## Rules for new labs

- Procedures, readings and expected observations follow the NIE handbook and standard practice. Every source goes in the lab's `references` with a link, and in the Sources table in `docs/ROADMAP.md`.
- Every lab has a `briefing` with the four pages above, so students know why, how and what they will come out with before they start.
- Every step has a `why`. Every mistake the runtime detects has a short title and a why.
- Readings are typed by the student at eye level. Nothing that a student would measure is shown as a number before they read it.

## Technology rooms

The Technology section has one room per subject: `app/src/rooms/et-workshop.json` and `app/src/rooms/bst-lab.json`, played by `app/src/rooms/explorer.ts`. Practical lists live in `app/src/catalogue/technology.ts`.

| Field | Meaning |
|---|---|
| `id`, `subject` | `et` or `bst`. The room opens at `#room-et` or `#room-bst`. |
| `title`, `intro`, `start` | Shown at the top of the room; `start` is the area the student begins in (the entrance). |
| `zones` | Areas on the 400 × 500 map: `id`, `name`, position and size, `kind` (`work`, `store`, `safety`, `outdoor`), `about`, `items` (each with a full `name` and a one-line `use`), and `practicals` (numbers in that subject that use the area). |

`app/src/rooms/rooms.test.ts` checks that areas stay inside the map and do not overlap, that every practical is placed in at least one area, and that names are written in full. When a Technology practical becomes playable, its runtime should draw on its room's map and equipment rather than define a new room.

## Technology practicals

A Technology practical is a data pack and runtime in `app/src/labs/<id>`, like the chemistry labs, and is marked ready in `READY` in `app/src/catalogue/technology.ts`. It does not draw its own room: its map is the subject's room file, and `activeZones` says which areas it uses (the rest show `lockText`).

The first one, `et03` (runtime `transistor-terminals-v1`), keeps its physics in `transistor.ts` with no drawing code, so it is unit tested in `transistor.test.ts`. Its data pack has `clothing` and `equipment` (each with `needed` and a `why` shown when a student picks something not needed), `mistakes` (text and why, keyed by the runtime), `steps` with conditions, and `questions` for the conclusions. The same rule applies as for chemistry: the student reads every value from the instrument and types it; nothing they would measure is shown in a table before they read it.

## Ordinary Level practicals (activity-v1)

Every Ordinary Level practical is a data pack in `app/src/labs/ol/data/olNN.json`, played by `app/src/labs/ol/runtime.ts`. Do not edit the JSON by hand: write the lab sheet in `app/tools/ol_labs_g10.py` or `ol_labs_g11.py` and run `python3 tools/ol_labs.py` from `app/`. That also rebuilds `src/catalogue/ordinary.ts` and the room `src/rooms/ol-lab.json`.

A lab sheet gives: grade, area, title, aim, whether it is a teacher demonstration, the work area (`bench`, `bio`, `phys`, `fume`, `table`), whether goggles and gloves are needed, the apparatus and chemicals (and two not-needed items, each with a reason), the bench `vessels`, the `steps`, the quiz, and the words for the briefing. Each step has: what the student does, why, what they see, how the vessels change (`set`), and optionally a prediction (`P`), wrong choices that count as technique mistakes (`X`), and a reading the student types (`R`).

Vessel kinds drawn by `app/src/labs/ol/draw.ts`: tube, beaker, flask, vflask, dish, lid, meter, bulb, leaf, device, slide, flower, pot, ramp, lever, screen, funnel, paper, cell. `app/src/labs/ol/labs.test.ts` checks every pack.

## Languages

The app's own words are in `app/src/i18n.ts` (`t(key)`), English first, with Sinhala in a second dictionary. Lab and list data keep English as the main fields and add Sinhala alongside: for Ordinary Level, each data pack has an `si` block (title, aim, overview pages, step titles, clothing, where the work happens), written in `app/tools/ol_si.py`. `pick(english, sinhala)` shows Sinhala when it is chosen and present, otherwise English. Keep English scientific terms in brackets after key Sinhala terms, and leave formulas, units and numbers as they are. `app/src/i18n.test.ts` checks every Sinhala key has an English original with the same placeholders, and that every Ordinary Level lab and room area has Sinhala.

# Roadmap and lab tracker

This file is the running record of what is built and what is next. Update it in the same change as any lab work.

## Phases

1. **Engine, toolkit and the measuring/titration family.** Practicals 3–6, 14, 19, 20, 36–38, 44, 45. These share the balance, measuring cylinder, pipette, burette and volumetric flask.
2. **Test-tube and qualitative labs.** Practicals 10, 11, 13, 15, 16, 18, 21–29. Needs a reaction-and-observation engine (colours, precipitates, gas tests, flame colours).
3. **Everything else.** Gases, heating, energetics, kinetics, equilibrium, electrochemistry, industrial labs and demonstrations: 1, 2, 7–9, 12, 17, 30–35, 39–43.
4. **Release.** Accounts and sign-in, store billing through RevenueCat, App Store and Google Play submission, privacy policy. Runs alongside phase 2.

## Done in 0.1.0

- App shell: catalogue of all 45 practicals, unit filter, free and locked labs, paywall, suggestion page.
- Lab data format (`docs/LAB_FORMAT.md`) and condition language; Practical 19 moved onto it.
- Shared toolkit of equipment drawings (`app/src/toolkit/glassware.js`).
- Backend: device accounts, entitlements, PayHere recurring checkout and verified notifications, RevenueCat webhook, results, suggestions with weekly digest and review API, optional GitHub Issues copy.

## Done in 0.1.1

- Subscriptions switch, off for v1: all labs free, paywall hidden, checkout closed. Backend setting `CHEMLAB_SUBSCRIPTIONS_ENABLED` overrides the app at start-up.

## Done in 0.1.1 (deploy)

- GitHub Pages workflow for the web app; Heroku setup (Procfile, Java 21, Postgres via buildpack) and deploy workflow for the backend.
- Native Android and iOS projects (Capacitor 6) with icons and splash screens; Android workflow for test APKs and signed Play Store bundles. See `docs/DEPLOY.md`.

## Done in 0.1.3

- Technology section, alongside Chemistry: a tab for each subject, Engineering Technology and Bio Systems Technology, with its own practical list and area filter.
- Two separate lab rooms you can walk around: the Engineering Technology workshop (12 areas) and the Bio Systems Technology lab with its field area (13 areas). Each area lists its equipment in full names, what each item is for, and which practicals use it (`app/src/rooms`).
- Suggestion form and backend accept Technology practical and room ids (`et01`, `bst12`, `room-et`).
- Data tests for the rooms: areas inside the map without overlaps, every practical placed in an area, no abbreviations (`npm test`).

## Done in 0.1.4

- First playable Technology practical: Engineering Technology Practical 3, finding the terminals of a transistor (`app/src/labs/et03`). Safety clothing at the workshop entrance, components from the drawers, leads into the right sockets, diode test, a meter check, all six probe pairs read and written down by the student, then base, type, emitter and collector worked out from their own readings. A random transistor and leg order every attempt; practice and exam modes; results saved like the chemistry labs. Free when subscriptions are switched on.
- Shared lab screen styles moved to `app/src/toolkit/lab.css` so chemistry and technology runtimes use the same look.
- The workshop map shows a Play link next to any practical that is ready.

## Done in 0.1.5

- Pre-lab briefing before the hands-on part of every playable lab (Chemistry Practical 19 and Engineering Technology Practical 3): why we do it, how it works with a diagram, the method step by step, and what the student comes out with. Reopened any time from the Overview button in the lab header (`app/src/toolkit/briefing.ts`).
- Sources: every playable lab links the documents it is based on at the end of its briefing, and the Chemistry and Technology lists link theirs at the bottom of the page. See "Sources" below.

## Done in 0.2.0

- **Ordinary Level section**: all 38 Grade 10 and Grade 11 Science practicals from the current National Institute of Education syllabi (revised for learning recovery), every one playable. Teacher demonstrations are marked. One school science lab room to explore.
- One runtime for all of them (`activity-v1`, `app/src/labs/ol`): safety clothing, collecting from the stores, then each step at the work area with a prediction first, unsafe choices that count as technique mistakes, observations written to a notebook, readings the student types, a quiz with explanations, and clearing up. No popups during the practical; the step card is on the page.
- The lab sheets are plain data in `app/tools/ol_labs_g10.py` and `app/tools/ol_labs_g11.py`; `python3 tools/ol_labs.py` builds the data packs, the list and the room.
- **Name sign-in**: every section stays locked until the student types a name (2 to 40 letters, any script). Only the name is kept. With a backend connected it is sent once a day, and the owner-only admin page on the backend (`/admin.html`, with the admin token; not part of the student app) shows total students, new and active in the last 7 days, and the latest 50 names. Backend: `POST /api/me/sign-in`, `GET /api/admin/users/stats`.
- **Popups on phones**: every lab popup opens as a bottom sheet with the lab still visible above it, and a Hide button shrinks it to a bar. Toasts move to the top of the screen on phones so they never cover buttons.

## Done in 0.3.0

- **English | සිංහල switch** in the app header and inside Ordinary Level labs. English is the default; the choice is remembered on the device. Anything not translated yet shows in English, so screens can mix the two.
- **Sinhala for the Ordinary Level section**: the app's own words (menus, name screen, step card, notebook, quiz, hints, popups), all 38 practical titles, the four overview pages of every practical, step titles, the lab map and room. Key scientific terms carry the English term in brackets, for example උත්ප්ලාවකය (upthrust).
- Chemistry and Technology show a "Sinhala coming soon" note when Sinhala is chosen.
- Sinhala font (Noto Sans Sinhala). Words live in `app/src/i18n.ts`; Ordinary Level Sinhala lives in `app/tools/ol_si.py` and is built into each lab by `tools/ol_labs.py`.

## Next

- Sinhala, next round: the detailed step text, predictions, quiz questions and equipment names inside Ordinary Level labs; then Chemistry and Technology. Ask a Sinhala-medium science teacher to review the terms in `app/tools/ol_si.py`.
- Tamil: add `ta` to `LANGS` in `app/src/i18n.ts` with its own dictionary.
- Deploy the backend (see `docs/DEPLOY.md`) so the user counter and results sync start working; until then the app runs in offline mode.
- Until then, a temporary Google Form ("Chem Lab sign-ins", in the owner's Google Drive) receives each new sign-in name once per device. When the backend counts users, set `signInForm` to `null` in `app/src/config.ts` and delete the code marked TEMPORARY in `app/src/services/user.ts`.
- Technology: check both practical lists against the National Institute of Education Grade 12 and Grade 13 Practical Activity Manuals and fix titles and numbers. Engineering Technology is the less certain of the two.
- Technology: next playable practicals on the room maps. Suggested: Engineering Technology 5 (half-wave rectification with an oscilloscope, reusing the Practical 3 bench) and Bio Systems Technology 3 (soil pH and electrical conductivity).

- Split the Practical 19 runtime further: move balance, pipette, burette and reading views into toolkit components that other labs mount.
- Build Practicals 3 and 4 (free labs) on those components.
- Sign-in (email or Google) so a subscription follows a student across devices.
- Flyway migrations instead of `ddl-auto: update`.

## All 45 practicals

| # | Practical | Phase | Status | Free |
|---|---|---|---|---|
| 1 | Demonstrating properties of cathode rays | 3 | To build |  |
| 2 | Displaying the shapes of molecules and ions by using models | 3 | To build |  |
| 3 | Handling glassware and four beam balance | 1 | To build | Yes |
| 4 | Preparation of standard solutions | 1 | To build | Yes |
| 5 | Experimental determination of the molar volume of a gas | 1 | To build |  |
| 6 | Experimental determination of relative atomic mass of magnesium using molar volume of hydrogen gas | 1 | To build |  |
| 7 | Experimental determination of the enthalpy of acid/base neutralization | 3 | To build |  |
| 8 | Validation of Hess law through experiments | 3 | To build |  |
| 9 | Comparison of reactions of s block metals with air, water, and acids | 3 | To build |  |
| 10 | Identification of elements in compounds by the flame test (Li, Na, K, Ca, Ba, Sr) | 2 | To build |  |
| 11 | Identification of anions (halides, SO₄²⁻, SO₃²⁻, S₂O₃²⁻, S²⁻, CO₃²⁻, NO₃⁻) | 2 | To build |  |
| 12 | Showing the presence of nitrogen in air by experiment | 3 | To build |  |
| 13 | Identification of halides | 2 | To build |  |
| 14 | Standardization of a solution of thiosulphate ions using KIO₃ and KI | 1 | To build |  |
| 15 | Identification of ammonia gas and ammonium salts | 2 | To build |  |
| 16 | Testing solubility of salts of s block elements | 2 | To build |  |
| 17 | Testing thermal stability of nitrates and carbonates of s block elements | 3 | To build |  |
| 18 | Identification of the colours of complex ions in aqueous medium | 2 | To build |  |
| 19 | Determination of the concentration of a ferrous ion solution using acidified potassium permanganate | 1 | Playable | Yes |
| 20 | Determination of the concentration of a KMnO₄ solution using acidified standard K₂C₂O₄ solution | 1 | To build |  |
| 21 | Observing the colours of the complexes of Cu(II), Ni(II) and Co(II) salts with hydrochloric acid and ammonia solutions | 2 | To build |  |
| 22 | Experimental observations of different oxidation states (+2, +4, +6, +7) of manganese-containing compounds using redox reactions | 2 | To build |  |
| 23 | Tests to identify Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ and Cr³⁺ ions using NaOH and NH₃ | 2 | To build |  |
| 24 | Observation of reactions and properties of alkenes and alkynes | 2 | To build |  |
| 25 | Examination of the properties of alcohols | 2 | To build |  |
| 26 | Examination of the properties of phenol | 2 | To build |  |
| 27 | Tests for aldehydes and ketones | 2 | To build |  |
| 28 | Examination of the properties of carboxylic acids | 2 | To build |  |
| 29 | Tests for aniline | 2 | To build |  |
| 30 | Experimental determination of the effect of acid concentration on the reaction rate between Mg and acids | 3 | To build |  |
| 31 | Experimental determination of the effect of concentration on the reaction rate between Na₂S₂O₃ and HNO₃ | 3 | To build |  |
| 32 | Experimental determination of the order of reaction with respect to Fe³⁺ for the reaction between Fe³⁺ and I⁻ | 3 | To build |  |
| 33 | Experimental study of the characteristics of a dynamic equilibrium system using the Fe³⁺ and SCN⁻ system | 3 | To build |  |
| 34 | Experimental study of the effect of temperature on the equilibrium system of NO₂ and N₂O₄ | 3 | To build |  |
| 35 | Experimental determination of the acidic/basic/neutral nature of aqueous salt solutions by testing pH | 3 | To build |  |
| 36 | Titration between Na₂CO₃ and HCl using phenolphthalein and methyl orange | 1 | To build |  |
| 37 | Experimental determination of the solubility product of Ca(OH)₂ | 1 | To build |  |
| 38 | Experimental determination of the distribution coefficient of ethanoic acid between water and 2-butanol | 1 | To build |  |
| 39 | Experimental determination of the relative position of commonly available metals in the electrochemical series | 3 | To build |  |
| 40 | Preparation of standard Ag(s), AgCl(s)|Cl⁻(aq) electrode | 3 | To build |  |
| 41 | Preparation of a soap sample in the laboratory | 3 | To build |  |
| 42 | Extracting essential oil by steam distillation | 3 | To build |  |
| 43 | Preparation of biodiesel | 3 | To build |  |
| 44 | Determination of the percentage of acetic acid in vinegar | 1 | To build |  |
| 45 | Determination of dissolved oxygen level in water by the Winkler method | 1 | To build |  |

## Technology section (provisional lists)

Numbers are this app's own until checked against the National Institute of Education manuals. Bio Systems Technology follows the practical activities in the National Institute of Education syllabus. Engineering Technology is drawn from practicals in common use.

### Engineering Technology (room: workshop)

| # | Practical | Area | Status |
|---|---|---|---|
| 1 | Testing the bulking of a sand sample | Civil technology | To build |
| 2 | Finding the silt percentage of a sand sample | Civil technology | To build |
| 3 | Finding the terminals of a transistor | Electrical and electronic technology | Playable |
| 4 | Building a bell switch circuit | Electrical and electronic technology | To build |
| 5 | Checking half-wave rectification with an oscilloscope | Electrical and electronic technology | To build |
| 6 | Wiring a domestic lighting and socket circuit | Electrical and electronic technology | To build |
| 7 | Soldering and desoldering electronic components | Electrical and electronic technology | To build |
| 8 | Turning a workpiece on the centre lathe | Mechanical and production technology | To build |
| 9 | Mechanical fitting: marking out, filing and sawing | Mechanical and production technology | To build |
| 10 | Joining steel plates by arc welding | Mechanical and production technology | To build |
| 11 | Joining steel plates by gas welding | Mechanical and production technology | To build |
| 12 | Making a sheet metal tray | Mechanical and production technology | To build |
| 13 | Bending a polyvinyl chloride pipe | Mechanical and production technology | To build |
| 14 | Operating pneumatic actuators and cylinders | Mechanical and production technology | To build |

### Bio Systems Technology (room: lab and field area)

| # | Practical | Area | Status |
|---|---|---|---|
| 1 | Finding soil texture, structure, colour and consistency | Soil | To build |
| 2 | Measuring bulk density, true density and porosity of soil | Soil | To build |
| 3 | Measuring soil pH and electrical conductivity | Soil | To build |
| 4 | Identifying soil macro-organisms | Soil | To build |
| 5 | Chain, compass and plane table surveying | Surveying and levelling | To build |
| 6 | Levelling by the height of instrument method and drawing contours | Surveying and levelling | To build |
| 7 | Finding a location with a hand-held Global Positioning System receiver | Surveying and levelling | To build |
| 8 | Building a model rainwater harvesting structure | Water | To build |
| 9 | Testing the physical, chemical and biological quality of water | Water | To build |
| 10 | Propagating plants by layering, budding and grafting | Plant production | To build |
| 11 | Micro-propagation of plants | Plant production | To build |
| 12 | Preparing and sterilising nursery media | Plant production | To build |
| 13 | Building an incubator from local materials | Animal and aquatic production | To build |
| 14 | Preparing larval feed and maintaining a fish tank | Animal and aquatic production | To build |
| 15 | Preserving food by different methods | Food science | To build |
| 16 | Sensory evaluation of a food product | Food science | To build |
| 17 | Finding the maturity index of a crop and reducing post-harvest loss | Food science | To build |
| 18 | Building a circulating hydroponic system | Controlled environment agriculture | To build |
| 19 | Installing and maintaining a centrifugal pump | Farm machinery and irrigation | To build |
| 20 | Assembling and calibrating a knapsack sprayer | Farm machinery and irrigation | To build |
| 21 | Installing a drip or simple sprinkler irrigation system | Farm machinery and irrigation | To build |
| 22 | Finding the moisture content of air-dried timber | Timber | To build |
| 23 | Extracting virgin coconut oil | Plantation crops | To build |
| 24 | Measuring voltage, current and resistance on a breadboard circuit | Electronics and automation | To build |
| 25 | Building an automated system with an Arduino board | Electronics and automation | To build |
| 26 | Finding the composition of solid waste and producing biogas | Environment | To build |

## Sources

Every lab and list links the documents it is drawn from. Add a source in the same change as the content it supports.

| What | Source |
|---|---|
| Chemistry list, Practical 19 | [G.C.E. (A/L) Chemistry Practical Handbook (2018), National Institute of Education](https://aceacademy.lk/papers/content/files/2022/02/Chemistry-Resource-Book---Chemistry-Practical-Handbook---English-Medium-.pdf) (copy hosted by Ace Academy) |
| Bio Systems Technology list | [Bio Systems Technology syllabus, Grades 12 and 13, National Institute of Education](https://nie.lk/pdffiles/tg/eALSyl%20BST.pdf); [Practical Activity Manual, listed on the resources page](https://nie.lk/showom3) |
| Engineering Technology list | [Grade 12 and 13 Practical Activity Manuals, listed on the resources page](https://nie.lk/showom3) (not yet checked); [Mr Tech Practical Center](https://practicals.mrtech.lk/); [StudentLanka practical videos](https://studentlanka.com/2019/01/03/a-l-engineering-technology-et-download-practical-videos/); [Open University of Sri Lanka workshop practice course](https://www.studysrilanka.org/short-course-in-introduction-to-workshop-practice-ousl-2023/) |
| Ordinary Level Science | [Grade 10 syllabus, revised](https://nie.lk/pdffiles/lostrec/eLearningLostRecovers%20Science%20Gr%2010.pdf); [Grade 10 Teacher's Guide](https://nie.lk/pdffiles/tg/e10tim110.pdf); [Grade 11 syllabus, revised](https://nie.lk/pdffiles/lostrec/eLearningLostRecovers%20Science%20Gr%2011.pdf) |
| Engineering Technology Practical 3 | The manuals above; [Meter check of a transistor, All About Circuits](https://www.allaboutcircuits.com/textbook/semiconductors/chpt-4/meter-check-transistor-bjt/) |

## Ordinary Level Science (all playable)

| # | Grade | Area | Practical | Teacher demonstration |
|---|---|---|---|---|
| 1 | 10 | Biology | Testing living matter for carbon, hydrogen and oxygen |  |
| 2 | 10 | Biology | Showing that an enzyme acts as a catalyst | Yes |
| 3 | 10 | Biology | Observing plant cells in an onion epidermal peel |  |
| 4 | 10 | Biology | Natural and artificial vegetative propagation |  |
| 5 | 10 | Biology | Identifying the parts of a flower |  |
| 6 | 10 | Biology | Bead experiment on patterns of heredity | Yes |
| 7 | 10 | Chemistry | Electrical conductivity of salt and sugar solutions |  |
| 8 | 10 | Chemistry | Comparing the melting points of sodium chloride and wax |  |
| 9 | 10 | Chemistry | Combination and decomposition reactions |  |
| 10 | 10 | Chemistry | Displacement and double displacement reactions |  |
| 11 | 10 | Chemistry | Reactions of metals with air, water and dilute acid | Yes |
| 12 | 10 | Chemistry | Displacement of copper by iron |  |
| 13 | 10 | Chemistry | Preparing and testing hydrogen gas | Yes |
| 14 | 10 | Chemistry | Factors affecting the rate of reaction | Yes |
| 15 | 10 | Physics | Motion of a trolley down a slope |  |
| 16 | 10 | Physics | Showing that acceleration is proportional to force |  |
| 17 | 10 | Physics | Factors affecting limiting friction | Yes |
| 18 | 10 | Physics | Finding the resultant of two forces | Yes |
| 19 | 10 | Physics | The turning effect of a force | Yes |
| 20 | 10 | Physics | Upthrust and Archimedes' principle | Yes |
| 21 | 10 | Physics | Conditions for sinking and floating | Yes |
| 22 | 10 | Physics | Relationship between voltage and current | Yes |
| 23 | 10 | Physics | Factors affecting the resistance of a conductor | Yes |
| 24 | 11 | Biology | Testing a leaf for starch and showing that oxygen is given off |  |
| 25 | 11 | Biology | Showing that carbon dioxide, light and chlorophyll are needed for photosynthesis |  |
| 26 | 11 | Chemistry | Preparing mixtures and factors affecting solubility | Yes |
| 27 | 11 | Chemistry | Preparing a solution of a given concentration | Yes |
| 28 | 11 | Chemistry | Separating the components of mixtures |  |
| 29 | 11 | Chemistry | Exothermic and endothermic reactions | Yes |
| 30 | 11 | Chemistry | Electrolytes and non-electrolytes | Yes |
| 31 | 11 | Chemistry | Electrolysis of acidulated water, sodium chloride solution and copper sulphate solution | Yes |
| 32 | 11 | Chemistry | Electroplating copper on iron | Yes |
| 33 | 11 | Chemistry | Factors affecting the rusting of iron | Yes |
| 34 | 11 | Physics | Demonstrating mechanical wave motion | Yes |
| 35 | 11 | Physics | Images formed by curved mirrors | Yes |
| 36 | 11 | Physics | Images formed by convex and concave lenses | Yes |
| 37 | 11 | Physics | Expansion of solids, liquids and gases | Yes |
| 38 | 11 | Physics | Force on a current-carrying conductor in a magnetic field | Yes |

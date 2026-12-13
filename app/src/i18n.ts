/**
 * Languages. English is complete; Sinhala covers the app's own words and the Ordinary Level section so far.
 * Anything without a translation falls back to English, so a screen can mix the two while translation continues.
 * Tamil can be added as another entry in LANGS with its own dictionary.
 */
export type Lang = 'en' | 'si';
export const LANGS: { id: Lang; label: string }[] = [{ id: 'en', label: 'English' }, { id: 'si', label: 'සිංහල' }];
const KEY = 'chemlab.lang';

function initial(): Lang {
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'si') return s; } catch { /* storage blocked */ }
  return 'en'; // English by default; Sinhala only when the student switches to it
}
let current: Lang = initial();
const listeners = new Set<(l: Lang) => void>();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export const lang = () => current;
export function setLang(l: Lang) {
  if (l === current) return;
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* storage blocked: still switches for this visit */ }
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  listeners.forEach((f) => f(l));
}
/** Run fn whenever the language changes. Returns a function that stops listening. */
export function onLang(fn: (l: Lang) => void): () => void { listeners.add(fn); return () => listeners.delete(fn); }

/** The Sinhala value when Sinhala is chosen and a translation exists; otherwise the English one. */
export function pick<T>(en: T, si?: T | null): T {
  if (current !== 'si' || si == null) return en;
  if (typeof si === 'string' && !si.trim()) return en;
  if (Array.isArray(si) && !si.length) return en;
  return si;
}

/** The English | සිංහල switch. Clicks are handled once, for the whole page, by installLangSwitch(). */
export function langToggle(extraClass = ''): string {
  return `<div class="lang-toggle ${extraClass}" role="group" aria-label="Language / භාෂාව">${LANGS.map((l) => `<button type="button" data-lang="${l.id}" aria-pressed="${l.id === current}" lang="${l.id}">${l.label}</button>`).join('')}</div>`;
}
let installed = false;
export function installLangSwitch() {
  if (installed) return; installed = true;
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-lang]');
    if (b) { e.preventDefault(); e.stopPropagation(); setLang(b.dataset.lang as Lang); }
  }, true);
}

/* ---------- the app's own words ---------- */
const EN = {
  'nav.ol': 'Ordinary Level', 'nav.chem': 'Chemistry', 'nav.tech': 'Technology', 'nav.subscribe': 'Subscribe', 'nav.plan': 'My plan', 'nav.improve': 'Suggest a change',
  'app.tagline': 'Ordinary and Advanced Level practicals', 'app.hi': 'Hi {name}', 'app.changeName': 'Not you? Change name',
  'name.welcome': 'Welcome to the virtual lab', 'name.change': 'Change your name',
  'name.intro': 'Type your name to start. We only keep your name, to greet you and to count how many students use the lab. No email or password is needed.',
  'name.introChange': 'Type the name you want to use.', 'name.label': 'Your name', 'name.placeholder': 'For example: Nimali',
  'name.start': 'Start', 'name.save': 'Save', 'name.cancel': 'Cancel', 'name.error': 'Type a name of 2 to 40 letters. Sinhala, Tamil and English are all fine.',
  'name.welcomeToast': 'Welcome, {name}!', 'name.saved': 'Name saved.',
  'soon.si': 'This section is in English for now. Sinhala is coming soon. The Ordinary Level section is already in Sinhala.',
  'ol.grade': 'Grade {g} Science', 'ol.roomTitle': 'School science lab',
  'ol.roomText': 'Every Ordinary Level Science practical from the current National Institute of Education syllabus, all playable. Practicals your teacher usually demonstrates are marked, and here you can do them yourself.',
  'ol.walk': 'Walk into the lab', 'ol.filter': 'Filter by area', 'area.All': 'All', 'area.Biology': 'Biology', 'area.Chemistry': 'Chemistry', 'area.Physics': 'Physics',
  'ol.note': 'The list follows the current Grade 10 and Grade 11 Science syllabi, which were revised for learning recovery. A new syllabus is being introduced, with the first Ordinary Level examination under it planned for 2029.',
  'card.practical': 'Practical {n}', 'card.play': 'Play', 'card.demo': 'Teacher demonstration', 'card.done': 'Done · {s} out of {o}',
  'lab.back': '← Ordinary Level practicals', 'lab.overview': 'Overview', 'lab.practice': 'Practice', 'lab.exam': 'Exam', 'lab.mistakes': 'Mistakes', 'lab.steps': 'Steps',
  'lab.map': '← Lab map', 'lab.gradeLine': 'Grade {g} {area}', 'lab.demo': 'Teacher demonstration',
  'app.beta': 'Beta', 'app.betaNote': 'Beta version: still being improved, so you may find mistakes. Please tell us through Suggest a change.',
  'lab.goThere': 'Go there', 'lab.storeCount': '{n} of {m} needed here collected',
  'lab.past': 'Past questions', 'past.title': 'Past exam questions', 'past.line': '{y} · Paper {p} · Question {q}', 'past.held': '{y} (held in {h})',
  'past.note': 'These G.C.E. O/L Science questions can be answered with what you do in this practical. Each one is summarised in our own words. Open the official paper for the exact question.',
  'past.point': 'Show the key point', 'past.open': 'Open the official paper (e-thaksalawa)',
  'lab.phase.ready': 'Get ready', 'lab.phase.practical': 'Practical', 'lab.phase.finish': 'Finish',
  'lab.step.wear': 'Put on {items}', 'lab.step.collect': 'Collect what you need from the {stores}',
  'lab.step.wearWhy': 'Only the clothing this practical needs. Tap anything else to see why it is not needed.',
  'lab.step.collectWhy': 'Take only what the practical needs. Picking something else explains why it is not needed.',
  'lab.step.quiz': 'Answer the questions', 'lab.step.quizWhy': 'Use what you saw. Each answer is explained after you check.',
  'lab.step.clean': 'Clear up and return everything', 'lab.step.cleanWhy': 'Leave the bench clean and safe for the next group.',
  'lab.store.app': 'Apparatus store', 'lab.store.chem': 'Chemical store', 'lab.and': ' and the ',
  'lab.next': 'Next:', 'lab.hint.wear': 'tap the clothing this practical needs.', 'lab.hint.toEntry': 'tap the entrance on the map and put on your safety clothing.',
  'lab.hint.take': 'tap each item this practical needs.', 'lab.hint.toStore': 'go to the {store} on the map.', 'lab.hint.toWork': 'go to {where} on the map.',
  'lab.hint.step': 'Step {i} of {n}:', 'lab.hint.quiz': 'answer the questions below your notebook.', 'lab.hint.clean': 'clear up and return everything.', 'lab.complete': 'Practical complete.', 'lab.wellDone': 'Well done.',
  'lab.wearTitle': 'Tap what this practical needs you to wear', 'lab.ready': 'Ready. Go to the {store}.', 'lab.storeTap': 'Tap what this practical needs',
  'lab.stepOf': 'Step {i} of {n}', 'lab.predict': 'Predict first:', 'lab.predicted': 'You predicted:', 'lab.see': 'You see:', 'lab.writeDown': 'Write it down',
  'lab.readFirst': 'Type the reading first.', 'lab.readWrong': 'That is not what the instrument shows. Look again.', 'lab.readWrongExam': 'Check the reading again.',
  'lab.readMistake': 'Reading written down wrongly', 'lab.readMistakeWhy': 'Read the instrument carefully and write exactly what it shows.',
  'lab.notebook': 'Your notebook', 'lab.notebookEmpty': 'What you see at each step is written here.', 'lab.predRight': 'Your prediction was right.', 'lab.predWrong': 'You predicted "{p}".',
  'lab.questions': 'Questions', 'lab.check': 'Check my answers', 'lab.answerAll': 'Answer every question first.', 'lab.correct': 'Correct.', 'lab.notQuite': 'Not quite. The answer is: {a}.',
  'lab.cleanTitle': 'Clear up', 'lab.cleanText': 'Turn off any burner, pour waste into the right container, rinse the glassware and return everything to the stores.', 'lab.cleanBtn': 'Clear up and return everything',
  'lab.doneTitle': 'Practical {n} complete', 'lab.doneScore': 'Questions: {s} out of {o}.', 'lab.doneMistakes': 'Technique mistakes: {m}.', 'lab.noMistakes': 'No technique mistakes.',
  'lab.again': 'Do it again', 'lab.backList': 'Back to practicals', 'lab.checked': 'Questions checked: {s} out of {o}. Now clear up.',
  'lab.notNeededWear': '{x}: not needed here.', 'lab.notNeededKit': '{x}: not needed for this practical.', 'lab.collected': 'Everything collected. Go to {where}.',
  'lab.dressFirst': 'Put on your safety clothing at the entrance first.', 'lab.collectFirst': 'Collect everything you need from the stores first.',
  'lab.start': 'Tap areas on the lab map to walk there. Put on your safety clothing, collect what you need, then work through each step at {where}. Before most steps you predict what will happen; then you see what really happens. Any readings you take, you type in yourself.',
  'lab.startModes': '<b>Practice</b> explains every step and mistake. <b>Exam</b> hides the hints until the end. You can reopen this overview at any time from the Overview button.',
  'lab.startPractice': 'Start in practice mode', 'lab.startExam': 'Start in exam mode',
  'brief.next': 'Next', 'brief.back': 'Back', 'brief.skip': 'Skip the overview', 'brief.start': 'Start the practical', 'brief.close': 'Back to the lab', 'brief.ready': 'Ready', 'brief.sources': 'Sources',
  'sheet.hide': 'Hide', 'sheet.show': 'Show',
  'room.visited': 'Areas visited', 'room.of': 'of', 'room.kept': 'Kept here', 'room.used': 'Used in', 'room.more': 'More practicals for this room are being built. Each one is played here, step by step, with this equipment.',
  'room.legend.work': 'Work area', 'room.legend.store': 'Store', 'room.legend.safety': 'Safety', 'room.legend.outdoor': 'Outdoors', 'room.back': '← {name} practicals',
};
export type Key = keyof typeof EN;

const SI: Partial<Record<Key, string>> = {
  'nav.ol': 'සාමාන්‍ය පෙළ', 'nav.chem': 'රසායන විද්‍යාව', 'nav.tech': 'තාක්ෂණවේදය', 'nav.subscribe': 'දායක වන්න', 'nav.plan': 'මගේ සැලැස්ම', 'nav.improve': 'යෝජනාවක් කරන්න',
  'app.tagline': 'සාමාන්‍ය පෙළ සහ උසස් පෙළ ප්‍රායෝගික පරීක්ෂණ', 'app.hi': 'ආයුබෝවන් {name}', 'app.changeName': 'ඔබ නොවේද? නම වෙනස් කරන්න',
  'name.welcome': 'අතථ්‍ය විද්‍යාගාරයට සාදරයෙන් පිළිගනිමු', 'name.change': 'ඔබේ නම වෙනස් කරන්න',
  'name.intro': 'ආරම්භ කිරීමට ඔබේ නම ටයිප් කරන්න. අප තබා ගන්නේ ඔබේ නම පමණි: ඔබට ආචාර කිරීමටත්, විද්‍යාගාරය භාවිත කරන සිසුන් ගණන ගණනය කිරීමටත්. විද්‍යුත් තැපෑලක් හෝ මුරපදයක් අවශ්‍ය නැත.',
  'name.introChange': 'ඔබට භාවිත කිරීමට අවශ්‍ය නම ටයිප් කරන්න.', 'name.label': 'ඔබේ නම', 'name.placeholder': 'උදාහරණයක්: නිමාලි',
  'name.start': 'ආරම්භ කරන්න', 'name.save': 'සුරකින්න', 'name.cancel': 'අවලංගු කරන්න', 'name.error': 'අකුරු 2 සිට 40 දක්වා නමක් ටයිප් කරන්න. සිංහල, දෙමළ සහ ඉංග්‍රීසි යන සියල්ල සුදුසුයි.',
  'name.welcomeToast': 'සාදරයෙන් පිළිගනිමු, {name}!', 'name.saved': 'නම සුරකින ලදී.',
  'soon.si': 'මෙම කොටස දැනට ඉංග්‍රීසියෙන් පමණි. සිංහල සංස්කරණය ඉක්මනින් එයි. සාමාන්‍ය පෙළ කොටස දැනටමත් සිංහලෙන් ඇත.',
  'ol.grade': '{g} ශ්‍රේණිය විද්‍යාව', 'ol.roomTitle': 'පාසල් විද්‍යාගාරය',
  'ol.roomText': 'වත්මන් ජාතික අධ්‍යාපන ආයතන විෂය නිර්දේශයේ සියලුම සාමාන්‍ය පෙළ විද්‍යා ප්‍රායෝගික පරීක්ෂණ, සියල්ල ක්‍රීඩා කළ හැකිය. සාමාන්‍යයෙන් ගුරුවරයා ආදර්ශනය කරන ප්‍රායෝගික සලකුණු කර ඇති අතර, මෙහිදී ඔබට ඒවා තනිවම කළ හැකිය.',
  'ol.walk': 'විද්‍යාගාරයට ඇතුළු වන්න', 'ol.filter': 'ක්ෂේත්‍රය අනුව පෙරන්න', 'area.All': 'සියල්ල', 'area.Biology': 'ජීව විද්‍යාව', 'area.Chemistry': 'රසායන විද්‍යාව', 'area.Physics': 'භෞතික විද්‍යාව',
  'ol.note': 'මෙම ලැයිස්තුව ඉගෙනුම් ප්‍රතිසාධනය සඳහා සංශෝධනය කළ වත්මන් 10 සහ 11 ශ්‍රේණි විද්‍යා විෂය නිර්දේශ අනුගමනය කරයි. නව විෂය නිර්දේශයක් හඳුන්වා දෙමින් පවතින අතර, ඒ යටතේ පළමු සාමාන්‍ය පෙළ විභාගය 2029 දී පැවැත්වීමට සැලසුම් කර ඇත.',
  'card.practical': 'ප්‍රායෝගික {n}', 'card.play': 'කරන්න', 'card.demo': 'ගුරු ආදර්ශනය', 'card.done': 'අවසන් · {o} න් {s}',
  'lab.back': '← සාමාන්‍ය පෙළ ප්‍රායෝගික', 'lab.overview': 'දළ විශ්ලේෂණය', 'lab.practice': 'පුහුණුව', 'lab.exam': 'විභාගය', 'lab.mistakes': 'වැරදි', 'lab.steps': 'පියවර',
  'lab.map': '← විද්‍යාගාර සිතියම', 'lab.gradeLine': '{g} ශ්‍රේණිය {area}', 'lab.demo': 'ගුරු ආදර්ශනය',
  'app.beta': 'Beta', 'app.betaNote': 'පරීක්ෂණ (Beta) සංස්කරණය: තවමත් වැඩිදියුණු කරමින් පවතින බැවින් වැරදි තිබිය හැක. කරුණාකර ඒවා අපට දන්වන්න.',
  'lab.goThere': 'එතැනට යන්න', 'lab.storeCount': 'මෙහි අවශ්‍ය {m} න් {n} ක් රැගෙන ඇත',
  'lab.past': 'පසුගිය ප්‍රශ්න', 'past.title': 'පසුගිය විභාග ප්‍රශ්න', 'past.line': '{y} · {p} පත්‍රය · ප්‍රශ්නය {q}', 'past.held': '{y} ({h} දී පැවැත්විණි)',
  'past.note': 'මෙම ප්‍රායෝගිකයේදී ඔබ කරන දේ මගින් පිළිතුරු දිය හැකි අ.පො.ස. (සා.පෙළ) විද්‍යාව ප්‍රශ්න මෙහි ඇත. සෑම ප්‍රශ්නයක්ම අපගේම වචනවලින් සාරාංශ කර ඇත. නියම ප්‍රශ්නය සඳහා නිල ප්‍රශ්න පත්‍රය විවෘත කරන්න.',
  'past.point': 'ප්‍රධාන කරුණ පෙන්වන්න', 'past.open': 'නිල ප්‍රශ්න පත්‍රය විවෘත කරන්න (ඊ-තක්සලාව)',
  'lab.phase.ready': 'සූදානම් වන්න', 'lab.phase.practical': 'ප්‍රායෝගිකය', 'lab.phase.finish': 'අවසන් කරන්න',
  'lab.step.wear': '{items} අඳින්න', 'lab.step.collect': '{stores} වෙතින් අවශ්‍ය දේ රැගෙන එන්න',
  'lab.step.wearWhy': 'මෙම ප්‍රායෝගිකයට අවශ්‍ය ඇඳුම් පමණි. වෙනත් දෙයක් තට්ටු කළ විට එය අවශ්‍ය නැත්තේ ඇයිදැයි පෙන්වයි.',
  'lab.step.collectWhy': 'ප්‍රායෝගිකයට අවශ්‍ය දේ පමණක් ගන්න. වෙනත් දෙයක් තෝරාගත් විට එය අවශ්‍ය නැත්තේ ඇයිදැයි පැහැදිලි කරයි.',
  'lab.step.quiz': 'ප්‍රශ්නවලට පිළිතුරු දෙන්න', 'lab.step.quizWhy': 'ඔබ දුටු දේ භාවිත කරන්න. පරීක්ෂා කළ පසු සෑම පිළිතුරක්ම පැහැදිලි කෙරේ.',
  'lab.step.clean': 'පිරිසිදු කර සියල්ල ආපසු තබන්න', 'lab.step.cleanWhy': 'ඊළඟ කණ්ඩායම සඳහා බංකුව පිරිසිදුව සහ ආරක්ෂිතව තබන්න.',
  'lab.store.app': 'උපකරණ ගබඩාව', 'lab.store.chem': 'රසායන ද්‍රව්‍ය ගබඩාව', 'lab.and': ' සහ ',
  'lab.next': 'ඊළඟට:', 'lab.hint.wear': 'මෙම ප්‍රායෝගිකයට අවශ්‍ය ඇඳුම් තට්ටු කරන්න.', 'lab.hint.toEntry': 'සිතියමේ ඇතුල්වීම තට්ටු කර ආරක්ෂිත ඇඳුම් අඳින්න.',
  'lab.hint.take': 'මෙම ප්‍රායෝගිකයට අවශ්‍ය සෑම අයිතමයක්ම තට්ටු කරන්න.', 'lab.hint.toStore': 'සිතියමේ {store} වෙත යන්න.', 'lab.hint.toWork': 'සිතියමේ {where} වෙත යන්න.',
  'lab.hint.step': '{n} න් {i} වන පියවර:', 'lab.hint.quiz': 'ඔබේ සටහන් පොතට පහළින් ඇති ප්‍රශ්නවලට පිළිතුරු දෙන්න.', 'lab.hint.clean': 'පිරිසිදු කර සියල්ල ආපසු තබන්න.', 'lab.complete': 'ප්‍රායෝගිකය අවසන්.', 'lab.wellDone': 'ඉතා හොඳයි.',
  'lab.wearTitle': 'මෙම ප්‍රායෝගිකයට ඔබ ඇඳිය යුතු දේ තට්ටු කරන්න', 'lab.ready': 'සූදානම්. {store} වෙත යන්න.', 'lab.storeTap': 'මෙම ප්‍රායෝගිකයට අවශ්‍ය දේ තට්ටු කරන්න',
  'lab.stepOf': '{n} න් {i} වන පියවර', 'lab.predict': 'පළමුව අනාවැකි කියන්න (predict):', 'lab.predicted': 'ඔබේ අනාවැකිය:', 'lab.see': 'ඔබ දකින්නේ:', 'lab.writeDown': 'සටහන් කරන්න',
  'lab.readFirst': 'පළමුව පාඨාංකය ටයිප් කරන්න.', 'lab.readWrong': 'උපකරණය පෙන්වන්නේ එය නොවේ. නැවත බලන්න.', 'lab.readWrongExam': 'පාඨාංකය නැවත පරීක්ෂා කරන්න.',
  'lab.readMistake': 'පාඨාංකය වැරදියට සටහන් කර ඇත', 'lab.readMistakeWhy': 'උපකරණය ප්‍රවේශමෙන් කියවා එය පෙන්වන දේ හරියටම ලියන්න.',
  'lab.notebook': 'ඔබේ සටහන් පොත', 'lab.notebookEmpty': 'සෑම පියවරකදීම ඔබ දකින දේ මෙහි ලියැවේ.', 'lab.predRight': 'ඔබේ අනාවැකිය නිවැරදියි.', 'lab.predWrong': 'ඔබේ අනාවැකිය වූයේ "{p}".',
  'lab.questions': 'ප්‍රශ්න', 'lab.check': 'මගේ පිළිතුරු පරීක්ෂා කරන්න', 'lab.answerAll': 'පළමුව සෑම ප්‍රශ්නයකටම පිළිතුරු දෙන්න.', 'lab.correct': 'නිවැරදියි.', 'lab.notQuite': 'එතරම් නිවැරදි නැත. පිළිතුර: {a}.',
  'lab.cleanTitle': 'පිරිසිදු කිරීම', 'lab.cleanText': 'දාහකය නිවා දමන්න, අපද්‍රව්‍ය නිවැරදි බහාලුමට දමන්න, වීදුරු උපකරණ සෝදා සියල්ල ගබඩාවලට ආපසු තබන්න.', 'lab.cleanBtn': 'පිරිසිදු කර සියල්ල ආපසු තබන්න',
  'lab.doneTitle': 'ප්‍රායෝගික {n} අවසන්', 'lab.doneScore': 'ප්‍රශ්න: {o} න් {s}.', 'lab.doneMistakes': 'ශිල්පීය වැරදි: {m}.', 'lab.noMistakes': 'ශිල්පීය වැරදි නැත.',
  'lab.again': 'නැවත කරන්න', 'lab.backList': 'ප්‍රායෝගික ලැයිස්තුවට', 'lab.checked': 'ප්‍රශ්න පරීක්ෂා කළා: {o} න් {s}. දැන් පිරිසිදු කරන්න.',
  'lab.notNeededWear': '{x}: මෙහි අවශ්‍ය නැත.', 'lab.notNeededKit': '{x}: මෙම ප්‍රායෝගිකයට අවශ්‍ය නැත.', 'lab.collected': 'සියල්ල රැගෙන ආවා. {where} වෙත යන්න.',
  'lab.dressFirst': 'පළමුව ඇතුල්වීමේදී ආරක්ෂිත ඇඳුම් අඳින්න.', 'lab.collectFirst': 'පළමුව ගබඩාවලින් අවශ්‍ය සියල්ල රැගෙන එන්න.',
  'lab.start': 'ගමන් කිරීමට විද්‍යාගාර සිතියමේ ස්ථාන තට්ටු කරන්න. ආරක්ෂිත ඇඳුම් ඇඳ, අවශ්‍ය දේ රැගෙන, {where} එක් එක් පියවර කරන්න. බොහෝ පියවරවලට පෙර සිදුවන්නේ කුමක්දැයි ඔබ අනාවැකි කියයි; ඉන්පසු සැබවින්ම සිදුවන දේ දකියි. ඔබ ගන්නා පාඨාංක (readings) ඔබම ටයිප් කරයි.',
  'lab.startModes': '<b>පුහුණුව</b> සෑම පියවරක්ම සහ වැරැද්දක්ම පැහැදිලි කරයි. <b>විභාගය</b> අවසානය දක්වා ඉඟි සඟවයි. දළ විශ්ලේෂණ බොත්තමෙන් ඕනෑම වේලාවක මෙය නැවත විවෘත කළ හැකිය.',
  'lab.startPractice': 'පුහුණු ප්‍රකාරයෙන් ආරම්භ කරන්න', 'lab.startExam': 'විභාග ප්‍රකාරයෙන් ආරම්භ කරන්න',
  'brief.next': 'ඊළඟ', 'brief.back': 'ආපසු', 'brief.skip': 'දළ විශ්ලේෂණය මඟ හරින්න', 'brief.start': 'ප්‍රායෝගිකය ආරම්භ කරන්න', 'brief.close': 'විද්‍යාගාරයට ආපසු', 'brief.ready': 'සූදානම්', 'brief.sources': 'මූලාශ්‍ර',
  'sheet.hide': 'සඟවන්න', 'sheet.show': 'පෙන්වන්න',
  'room.visited': 'ගිය ස්ථාන', 'room.of': '/', 'room.kept': 'මෙහි තබා ඇති දේ', 'room.used': 'භාවිත වන ප්‍රායෝගික', 'room.more': 'මෙම කාමරය සඳහා තවත් ප්‍රායෝගික සාදමින් පවතී.',
  'room.legend.work': 'වැඩ ස්ථානය', 'room.legend.store': 'ගබඩාව', 'room.legend.safety': 'ආරක්ෂාව', 'room.legend.outdoor': 'එළිමහන', 'room.back': '← {name} ප්‍රායෝගික',
};

/** A string in the current language, with {placeholders} filled in. Missing Sinhala falls back to English. */
export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = (current === 'si' && SI[key]) || EN[key];
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
export const DICTS = { EN, SI };

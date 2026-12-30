import { parseLabel, check, message, complaintDraft } from './index.js';
import { FIELDS, NAMES, checkNumbers, suggest } from './numbers.js';
import { createFigure } from './body.js';

const T = {
  en: {
    kGrams200: 'Small sachet, mixed in 200 ml', more: 'Type or see the label text', shop: 'Show the shopkeeper', close: 'Close', card: 'Please give me WHO-formula ORS (Oral Rehydration Salts I.P.), not an electrolyte drink.', sugarPack: 'Sugar in 1 litre of this: about {n} teaspoons', sugarWho: 'WHO ORS has about 3 teaspoons of glucose in 1 litre',
    nums: 'Confirm the numbers on the packet', kGrams: 'Sachet in grams, mixed in 1 litre', kLitre: 'Table in mmol per litre', kDrink: 'Drink, per 100 ml', confirm: 'I compared every number with the packet, and it lists no other sugar, juice or salt.', checkNums: 'Check these numbers',
    type: 'Type the label text', back: 'Back', readTitle: 'Check the label text', again: 'Check another label', editText: 'Change the text',
    figure: 'The figure is a picture only. It does not measure anyone\'s health.', sample: 'Sample', langs: 'Language',
    sugar: 'Sugar (g/L)', appLimit: 'at most 38, this app\'s own limit (not WHO)',
    intro: 'Check an ORS label against the WHO formula.', take: 'Take a photo of the label', upload: 'Upload a photo',
    privacy: 'Your photo stays on this device. It is never uploaded.', samples: 'Or try a sample (made-up labels)',
    s1: 'Sample 1: ORS sachet', s2: 'Sample 2: sweet drink', s3: 'Sample 3: incomplete label',
    edit: 'Label text in English. Compare it with the pack, correct mistakes, or type it here.', check: 'Text is correct — check it',
    reading: 'Reading the photo…', read: 'Now compare the text below with the pack and correct it.',
    failed: 'Could not read the photo. Please type the label text below.', use: 'Use the photo reading',
    notApplied: 'The photo reading was not applied because you typed. Your text is kept.', empty: 'Type or read the label text first.',
    speak: 'Read aloud', todo: 'What to do', reasons: 'Reasons (in English)', none: 'No differences found in what was read.',
    values: 'Amounts per litre (mmol/L)', part: 'Substance', label: 'This label', who: 'WHO range', missing: 'not found',
    atLeast: 'at least the sodium level, at most 111', total: 'Total', complaint: 'Complaint draft (edit before sending)', copy: 'Copy draft',
    copied: 'Copied.', select: 'Text selected. Copy it from the menu.', medical: 'This is not medical advice.',
    urgent: 'If the person is very drowsy, cannot drink, keeps vomiting or has blood in the stool, get medical help now.',
    words: { matches: 'Matches', does_not_match: 'Does not match', cannot_tell: 'Cannot tell' },
    do: { matches: 'Check that the pack text is what you confirmed. Mix exactly as the pack says, and check the expiry date.',
      does_not_match: 'Do not treat this as WHO ORS. Ask a pharmacist or health worker for WHO-formula ORS.',
      cannot_tell: 'Check the text for reading mistakes, photograph the ingredients and mixing directions, or show the pack to a pharmacist.' },
    parts: { sodium: 'Sodium', glucose: 'Glucose', potassium: 'Potassium', citrate: 'Citrate', chloride: 'Chloride' },
  },
  hi: {
    kGrams200: 'छोटा पाउच, 200 ml पानी में', more: 'लेबल का पाठ देखें या टाइप करें', shop: 'दुकानदार को दिखाएँ', close: 'बंद करें', card: 'कृपया मुझे WHO फ़ॉर्मूला वाला ORS (ओरल रिहाइड्रेशन सॉल्ट्स I.P.) दीजिए, इलेक्ट्रोलाइट ड्रिंक नहीं।', sugarPack: 'इसके 1 लीटर में चीनी: लगभग {n} चम्मच', sugarWho: 'WHO ORS के 1 लीटर में लगभग 3 चम्मच ग्लूकोज़ होता है',
    nums: 'पैकेट पर लिखी संख्याएँ जाँचें', kGrams: 'पाउच, ग्राम में, 1 लीटर पानी में', kLitre: 'तालिका, mmol प्रति लीटर', kDrink: 'पेय, प्रति 100 ml', confirm: 'मैंने हर संख्या पैकेट से मिला ली है, और उस पर कोई और चीनी, जूस या नमक नहीं लिखा है।', checkNums: 'इन संख्याओं को जाँचें',
    type: 'लेबल का पाठ टाइप करें', back: 'वापस', readTitle: 'लेबल का पाठ जाँचें', again: 'दूसरा लेबल जाँचें', editText: 'पाठ बदलें',
    figure: 'यह आकृति सिर्फ़ एक चित्र है। यह किसी की सेहत नहीं मापती।', sample: 'नमूना', langs: 'भाषा',
    sugar: 'चीनी (g/L)', appLimit: 'अधिकतम 38, इस ऐप की अपनी सीमा (WHO की नहीं)',
    intro: 'ORS लेबल को WHO फ़ॉर्मूले से मिलाकर जाँचें।', take: 'लेबल की फ़ोटो लें', upload: 'फ़ोटो अपलोड करें',
    privacy: 'आपकी फ़ोटो इसी फ़ोन में रहती है। कहीं अपलोड नहीं होती।', samples: 'या नमूना आज़माएँ (काल्पनिक लेबल)',
    s1: 'नमूना 1: ORS पाउच', s2: 'नमूना 2: मीठा पेय', s3: 'नमूना 3: अधूरा लेबल',
    edit: 'लेबल का अंग्रेज़ी पाठ। पैक से मिलाएँ, गलतियाँ सुधारें, या यहाँ टाइप करें।', check: 'पाठ सही है — जाँचें',
    reading: 'फ़ोटो पढ़ी जा रही है…', read: 'अब नीचे का पाठ पैक से मिलाएँ और सुधारें।',
    failed: 'फ़ोटो पढ़ी नहीं जा सकी। कृपया नीचे लेबल का पाठ टाइप करें।', use: 'फ़ोटो से पढ़ा पाठ लें',
    notApplied: 'आपने टाइप किया, इसलिए फ़ोटो से पढ़ा पाठ नहीं लगाया गया। आपका पाठ वैसा ही है।', empty: 'पहले लेबल का पाठ टाइप करें या फ़ोटो से पढ़ें।',
    speak: 'बोलकर सुनाएँ', todo: 'क्या करें', reasons: 'कारण (अंग्रेज़ी में)', none: 'पढ़े गए पाठ में कोई अंतर नहीं मिला।',
    values: 'प्रति लीटर मात्रा (mmol/L)', part: 'पदार्थ', label: 'यह लेबल', who: 'WHO सीमा', missing: 'नहीं मिला',
    atLeast: 'कम से कम सोडियम जितना, अधिकतम 111', total: 'कुल', complaint: 'शिकायत का मसौदा (भेजने से पहले सुधारें)', copy: 'मसौदा कॉपी करें',
    copied: 'कॉपी हो गया।', select: 'पाठ चुन लिया गया है। मेनू से कॉपी करें।', medical: 'यह चिकित्सा सलाह नहीं है।',
    urgent: 'अगर व्यक्ति बहुत सुस्त है, पी नहीं पा रहा, बार-बार उल्टी हो रही है या मल में खून है, तो तुरंत इलाज लें।',
    words: { matches: 'मेल खाता है', does_not_match: 'मेल नहीं खाता', cannot_tell: 'बता नहीं सकते' },
    do: { matches: 'देख लें कि पैक पर वही लिखा है जो आपने पक्का किया। पैक पर लिखे अनुसार ही घोलें और एक्सपायरी तारीख देखें।',
      does_not_match: 'इसे WHO ORS न मानें। फ़ार्मासिस्ट या स्वास्थ्य कर्मी से WHO फ़ॉर्मूले वाला ORS माँगें।',
      cannot_tell: 'पाठ में पढ़ने की गलतियाँ देखें, सामग्री और घोलने के निर्देश की फ़ोटो लें, या पैक फ़ार्मासिस्ट को दिखाएँ।' },
    parts: { sodium: 'सोडियम', glucose: 'ग्लूकोज़', potassium: 'पोटैशियम', citrate: 'साइट्रेट', chloride: 'क्लोराइड' },
  },
  mr: {
    kGrams200: 'लहान पुडी, 200 ml पाण्यात', more: 'लेबलचा मजकूर पहा किंवा टाइप करा', shop: 'दुकानदाराला दाखवा', close: 'बंद करा', card: 'कृपया मला WHO फॉर्म्युला असलेले ORS (ओरल रिहायड्रेशन सॉल्ट्स I.P.) द्या, इलेक्ट्रोलाइट ड्रिंक नको.', sugarPack: 'याच्या 1 लिटरमध्ये साखर: सुमारे {n} चमचे', sugarWho: 'WHO ORS च्या 1 लिटरमध्ये सुमारे 3 चमचे ग्लुकोज असते',
    nums: 'पाकिटावरील आकडे तपासा', kGrams: 'पुडी, ग्रॅममध्ये, 1 लिटर पाण्यात', kLitre: 'तक्ता, mmol प्रति लिटर', kDrink: 'पेय, प्रति 100 ml', confirm: 'मी प्रत्येक आकडा पाकिटाशी ताडून पाहिला आहे, आणि त्यावर दुसरी साखर, रस किंवा मीठ लिहिलेले नाही.', checkNums: 'हे आकडे तपासा',
    type: 'लेबलचा मजकूर टाइप करा', back: 'मागे', readTitle: 'लेबलचा मजकूर तपासा', again: 'दुसरे लेबल तपासा', editText: 'मजकूर बदला',
    figure: 'ही आकृती फक्त एक चित्र आहे. ती कोणाचेही आरोग्य मोजत नाही.', sample: 'नमुना', langs: 'भाषा',
    sugar: 'साखर (g/L)', appLimit: 'कमाल 38, या ॲपची स्वतःची मर्यादा (WHO ची नाही)',
    intro: 'ORS लेबल WHO सूत्राशी जुळवून तपासा.', take: 'लेबलचा फोटो काढा', upload: 'फोटो अपलोड करा',
    privacy: 'तुमचा फोटो याच फोनमध्ये राहतो. तो कुठेही अपलोड होत नाही.', samples: 'किंवा नमुना वापरून पाहा (काल्पनिक लेबल)',
    s1: 'नमुना 1: ORS पाकीट', s2: 'नमुना 2: गोड पेय', s3: 'नमुना 3: अपूर्ण लेबल',
    edit: 'लेबलवरील इंग्रजी मजकूर. पाकिटाशी ताडून पाहा, चुका दुरुस्त करा, किंवा येथे टाइप करा.', check: 'मजकूर बरोबर आहे — तपासा',
    reading: 'फोटो वाचत आहे…', read: 'आता खालील मजकूर पाकिटाशी ताडून दुरुस्त करा.',
    failed: 'फोटो वाचता आला नाही. कृपया खाली लेबलचा मजकूर टाइप करा.', use: 'फोटोवरून वाचलेला मजकूर वापरा',
    notApplied: 'तुम्ही टाइप केल्यामुळे फोटोवरून वाचलेला मजकूर लावला नाही. तुमचा मजकूर तसाच आहे.', empty: 'आधी लेबलचा मजकूर टाइप करा किंवा फोटोवरून वाचा.',
    speak: 'वाचून दाखवा', todo: 'काय करावे', reasons: 'कारणे (इंग्रजीत)', none: 'वाचलेल्या मजकुरात फरक आढळला नाही.',
    values: 'प्रति लिटर प्रमाण (mmol/L)', part: 'घटक', label: 'हे लेबल', who: 'WHO मर्यादा', missing: 'आढळले नाही',
    atLeast: 'किमान सोडियमइतके, कमाल 111', total: 'एकूण', complaint: 'तक्रारीचा मसुदा (पाठवण्यापूर्वी दुरुस्त करा)', copy: 'मसुदा कॉपी करा',
    copied: 'कॉपी झाले.', select: 'मजकूर निवडला आहे. मेनूमधून कॉपी करा.', medical: 'हा वैद्यकीय सल्ला नाही.',
    urgent: 'व्यक्ती खूप गुंगीत असेल, पिऊ शकत नसेल, सतत उलट्या होत असतील किंवा शौचात रक्त असेल, तर लगेच वैद्यकीय मदत घ्या.',
    words: { matches: 'जुळते', does_not_match: 'जुळत नाही', cannot_tell: 'सांगता येत नाही' },
    do: { matches: 'तुम्ही निश्चित केलेला मजकूरच पाकिटावर आहे का ते पाहा. पाकिटावर लिहिल्याप्रमाणेच विरघळवा आणि मुदत तारीख तपासा.',
      does_not_match: 'हे WHO ORS समजू नका. फार्मासिस्ट किंवा आरोग्य कर्मचाऱ्याकडे WHO सूत्राचे ORS मागा.',
      cannot_tell: 'मजकुरातील वाचनाच्या चुका तपासा, घटक व विरघळवण्याच्या सूचनांचा फोटो काढा, किंवा पाकीट फार्मासिस्टला दाखवा.' },
    parts: { sodium: 'सोडियम', glucose: 'ग्लुकोज', potassium: 'पोटॅशियम', citrate: 'सायट्रेट', chloride: 'क्लोराइड' },
  },
};

const SAMPLES = {
  s1: 'ORS - Oral Rehydration Salts. Each sachet (20.5 g) contains:\nSodium Chloride IP 2.6 g\nDextrose (Anhydrous) IP 13.5 g\nPotassium Chloride IP 1.5 g\nSodium Citrate IP 2.9 g\nDissolve the contents in 1 litre of drinking water.',
  s2: 'ORS drink. Per 100 ml: Sugar 9 g, Sodium 40 mg, Potassium 20 mg',
  s3: 'ORS\nSodium Chloride 2.6 g\nDextrose 13.5 g',
};
// Display only; mirrors the ranges in check.js.
const RANGES = { sodium: '60-90', glucose: null, potassium: '15-25', citrate: '8-12', chloride: '50-80' };
const VOICE_LANG = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
const SCREENS = { scan: 'scan', text: 'read', result: 'result' };
// The sugar cut-off in check.js is this app's own choice, so every place that shows it says so.
const SUGAR = /^Sugar is ([\d.]+) g per litre; more than ([\d.]+) g per litre does not match\.$/;
const ownLimit = (line) => line.replace(SUGAR, 'Sugar is $1 g per litre; more than $2 g per litre does not match (this app\'s own limit, not a WHO figure).');
const ORDER = ['scan', 'text', 'result'];

const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text ?? '', ...(cls ? { className: cls } : {}) });
const speech = window.speechSynthesis;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let lang = 'en';
let result = null;
let status = '';
let screen = 'scan';
let job = 0; // a newer photo or sample makes older OCR output stale
let typed = false; // typed since the current photo was picked
let pending = null; // an OCR reading held back to keep typed text
let draftSource = null; // label text the complaint draft was made from
try { if (T[localStorage.lang]) lang = localStorage.lang; } catch { /* storage blocked */ }

// The stage figure. "#capture" in the address hands its clock to a capture script.
const CAPTURE = location.hash === '#capture';
const figure = createFigure($('figure'), CAPTURE ? { manual: true, sharp: 2 } : {});
const LIFT = { scan: 0, text: 0, result: 0 };
const syncFigure = () => figure.set(screen === 'result' && result ? 'result' : status === 'reading' ? 'scan' : 'idle', result?.verdict, { lift: LIFT[screen] });

const voice = () => speech?.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
const setStatus = (key) => {
  status = key;
  $('status').textContent = key ? T[lang][key] : '';
  document.body.toggleAttribute('data-reading', key === 'reading');
  syncFigure();
};

// Screens: scan -> text -> result. `stack` mirrors this tab's history entries, so the
// browser's back button, the header Back and the result buttons always agree.
const stack = ['scan'];
let at = 0; // where we are in `stack`; entries after it are forward history
let onArrive = null; // work to do when a history move lands (see "Check another label")
function go(next, { push = true, focus = true, instant = false, then } = {}) {
  if (next === 'result' && !result) next = 'text';
  if (next === screen) { then?.(); return; }
  document.documentElement.dataset.dir = ORDER.indexOf(next) < ORDER.indexOf(screen) ? 'back' : 'fwd';
  const apply = () => {
    screen = next;
    document.body.dataset.screen = next;
    for (const [key, id] of Object.entries(SCREENS)) $(id).hidden = key !== next || (key === 'result' && !result);
    $('back').hidden = next === 'scan';
    speech?.cancel();
    then?.();
    setStatus(status);
    fitStage();
    window.scrollTo(0, 0);
  };
  if (push) { stack.length = at + 1; stack.push(next); at = stack.length - 1; history.pushState({ i: at }, ''); }
  // Leaving the text screen stops a photo reading that is still running.
  if (screen === 'text' && status === 'reading') { job++; status = ''; }
  const vt = !instant && !calm.matches && !CAPTURE && document.startViewTransition ? document.startViewTransition(apply) : null;
  if (!vt) apply();
  else { document.documentElement.classList.add('moving'); vt.finished.finally(() => document.documentElement.classList.remove('moving')); }
  const moved = vt?.updateCallbackDone ?? null;
  if (!moved) { $(SCREENS[next]).classList.remove('enter'); void $(SCREENS[next]).offsetWidth; $(SCREENS[next]).classList.add('enter'); }
  if (focus) Promise.resolve(moved).then(() => (next === 'result' ? $('result') : $(next === 'scan' ? 'scan-h' : 'read-h')).focus({ preventScroll: true }));
}
// Step back one entry; land on `fallback` when there is nothing behind us.
function back(fallback) {
  if (at > 0) history.back();
  else go(fallback, { push: false });
}
addEventListener('popstate', (e) => {
  const i = Math.min(e.state?.i ?? 0, stack.length - 1);
  at = i;
  let next = stack[i] ?? 'scan';
  if (next === 'result' && !result) { next = 'text'; stack[i] = next; }
  const then = onArrive;
  onArrive = null;
  go(next, { push: false, then });
});

// Keep the figure clear of whatever text sits over the stage on this screen.
function fitStage() {
  const over = $(SCREENS[screen]).querySelector('.over');
  const kids = [...over.children].filter((c) => !c.hidden);
  if (!kids.length) return;
  const top = Math.min(...kids.map((c) => c.getBoundingClientRect().top));
  const room = over.getBoundingClientRect().bottom - top + 12;
  document.body.style.setProperty('--over', `${Math.ceil(room)}px`);
}
addEventListener('resize', fitStage);
document.fonts?.ready.then(fitStage);

function sachet(key, t) {
  const [num, ...name] = t[key].split(':');
  const b = Object.assign(document.createElement('button'), { type: 'button', className: `sachet ${key}` });
  b.append(el('span', num.trim(), 'sachet-num'), el('span', name.join(':').trim() || t[key], 'sachet-name'));
  b.addEventListener('click', () => { reset(); clearPhoto(); $('text').value = SAMPLES[key]; show(); });
  return b;
}

// A track per substance: the WHO range as a band, this label's amount as a mark.
function track(part, v, fixed) {
  const bar = el('span', '', 'track');
  const nums = (x) => [x].flat().map(Number).filter(Number.isFinite);
  let lo; let hi;
  if (fixed) [lo, hi] = fixed;
  else if (RANGES[part]) [lo, hi] = RANGES[part].split('-').map(Number);
  else { lo = Math.max(...nums(result.perLitre.sodium), -Infinity); hi = 111; }
  const vals = v === undefined ? [] : nums(v);
  const max = Math.max(hi * 1.6, ...vals.map((x) => x * 1.08));
  if (Number.isFinite(lo) && lo <= hi) {
    const band = el('span', '', 'band');
    band.style.left = `${(lo / max) * 100}%`;
    band.style.width = `${((hi - lo) / max) * 100}%`;
    bar.append(band);
  }
  for (const x of vals) {
    const mark = el('span', '', 'dot');
    mark.style.left = `${Math.min(x / max, 1) * 100}%`;
    bar.append(mark);
  }
  if (!vals.length) bar.classList.add('none');
  return bar;
}

function render() {
  const t = T[lang];
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = t[node.dataset.t];
  for (const b of $('langs').children) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  $('langs').setAttribute('aria-label', t.langs);
  $('copied').textContent = '';
  $('samples').replaceChildren(...Object.keys(SAMPLES).map((key) => sachet(key, t)));
  setStatus(status);
  drawBoxes();
  $('use').hidden = pending === null;
  $('result').hidden = !result || screen !== 'result';
  speech?.cancel();
  fitStage();
  if (!result) return;
  document.body.dataset.verdict = result.verdict;
  $('verdict').dataset.verdict = result.verdict;
  $('icon').firstElementChild.setAttribute('href', `#i-${result.verdict}`);
  $('word').textContent = t.words[result.verdict];
  $('message').textContent = message(result, lang);
  $('todo').textContent = t.do[result.verdict];
  $('speak').hidden = !voice();
  $('shop').hidden = result.verdict === 'matches';
  $('card-text').textContent = t.card;
  $('card-say').hidden = !voice();
  drawSugar(t);
  $('reasons').replaceChildren(...(result.reasons.length ? result.reasons.map(ownLimit) : [t.none]).map((r) => el('li', r)));
  $('values').replaceChildren(...Object.entries(RANGES).map(([part, range]) => {
    const v = result.perLitre[part];
    const row = document.createElement('tr');
    const cell = el('td', '', v === undefined ? 'missing' : '');
    cell.append(el('span', v === undefined ? t.missing : [v].flat().join('-'), 'amount'), track(part, v));
    row.append(el('th', t.parts[part]), cell, el('td', range ?? t.atLeast));
    return row;
  }));
  const all = Object.keys(RANGES).map((part) => result.perLitre[part]);
  if (all.every((v) => v !== undefined)) { // total osmolarity, only when nothing is missing
    const sum = [0, 1].map((i) => all.reduce((s, v) => s + [v].flat().at(i && -1), 0));
    const row = document.createElement('tr');
    const total = [...new Set(sum.map((v) => Math.round(v)))].join('-');
    row.append(el('th', `${t.total} (mOsm/L)`), el('td', total), el('td', '200-310'));
    $('values').append(row);
  }
  const sugar = result.reasons.map((r) => r.match(SUGAR)).find(Boolean);
  if (sugar) {
    const row = document.createElement('tr');
    const cell = el('td');
    const bar = track('sugar', Number(sugar[1]), [0, Number(sugar[2])]);
    bar.classList.add('own');
    cell.append(el('span', sugar[1], 'amount'), bar);
    row.append(el('th', t.sugar), cell, el('td', t.appLimit));
    $('values').append(row);
  }
  fitStage();
}

let read = {};
function drawBoxes(values) {
  const t = T[lang];
  const type = $('kind').value;
  const old = values ?? Object.fromEntries([...$('boxes').querySelectorAll('input')].map((i) => [i.name, i.value]));
  $('boxes').replaceChildren(...FIELDS[type].map((key) => {
    const label = el('label');
    const unit = type === 'litre' ? 'mmol/L' : type.startsWith('grams') || key === 'sugar' ? 'g' : 'mg';
    const name = key === 'sugar' ? t.sugar : type === 'litre' && key === 'glucose' ? NAMES.glucose : NAMES[key] ?? t.parts[key];
    const input = Object.assign(document.createElement('input'), { name: key, inputMode: 'decimal', autocomplete: 'off', value: old[key] ?? '' });
    input.addEventListener('input', () => { typed = true; $('confirmed').checked = false; });
    label.append(el('span', `${name} (${unit})`), input);
    return label;
  }));
}
function fillBoxes(text) {
  read = parseLabel(text);
  const s = suggest(text, read);
  $('kind').value = s.type;
  $('confirmed').checked = false;
  drawBoxes(s.values);
}
function showNumbers() {
  const values = Object.fromEntries([...$('boxes').querySelectorAll('input')].map((i) => [i.name, i.value.replace(',', '.')]));
  result = checkNumbers($('kind').value, values, $('confirmed').checked, read);
  finish(JSON.stringify([values, result.verdict]));
}

// Sugar per litre as 4 g teaspoons, only when the sugar is known.
function drawSugar(t) {
  const said = result.reasons.map((r) => r.match(SUGAR)).find(Boolean);
  const mmol = [result.perLitre.glucose].flat()[0];
  const grams = said ? Number(said[1]) : mmol ? (mmol * 180.16) / 1000 : 0;
  const n = Math.round(grams / 4);
  $('sugar').hidden = n < 1;
  if (n < 1) return;
  $('sugar-pack').textContent = t.sugarPack.replace('{n}', n);
  $('spoons-pack').textContent = '🥄'.repeat(Math.min(n, 60));
  $('sugar-who').textContent = t.sugarWho;
}

function clearResult() {
  result = null;
  delete document.body.dataset.verdict;
  if (status !== 'reading' && status !== 'notApplied') status = '';
  $('copied').textContent = '';
  render();
}

function reset() {
  job++;
  pending = null;
  status = '';
  read = {};
  $('more').open = true;
  $('confirmed').checked = false;
  $('boxes').replaceChildren();
  clearResult();
}

function finish(source) {
  const draft = complaintDraft(result, { date: new Date().toLocaleDateString('en-IN') });
  $('complaint').hidden = !draft;
  if (source !== draftSource) {
    draftSource = source;
    $('draft').value = draft ? draft.split('\n').map((l) => (l.startsWith('- ') ? `- ${ownLimit(l.slice(2))}` : l)).join('\n') : '';
  }
  $('copied').textContent = '';
  if (status !== 'reading' && status !== 'notApplied') status = '';
  render();
  go('result');
}

function show() {
  if (!$('text').value.trim()) return setStatus('empty');
  result = check(parseLabel($('text').value));
  finish($('text').value);
}

function clearPhoto() {
  if ($('photo').src) URL.revokeObjectURL($('photo').src);
  $('photo').removeAttribute('src');
  $('photo-frame').hidden = true;
}

// One OCR worker, created on first use; everything is loaded from vendor/.
let worker = null;
const vendor = (f) => new URL(`vendor/${f}`, location.href).href;
function getWorker() {
  worker ??= new Promise((resolve, reject) => {
    window.Tesseract.createWorker('eng', 1, {
      workerPath: vendor('worker.min.js'), corePath: vendor('tesseract-core-simd-lstm.wasm.js'), langPath: vendor(''),
      workerBlobURL: false, cacheMethod: 'none', errorHandler: reject,
    }).then(async (w) => { await w.setParameters({ tessedit_pageseg_mode: '4' }); return w; }).then(resolve, reject);
  });
  return worker;
}

async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width * scale, height: bitmap.height * scale });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function readPhoto(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  reset();
  clearPhoto();
  go('text');
  const mine = job;
  $('photo').src = URL.createObjectURL(file);
  $('text').value = '';
  typed = false;
  setStatus('reading');
  let timer;
  try {
    const read = (async () => (await (await getWorker()).recognize(await shrink(file))).data.text.trim())();
    const text = await Promise.race([read, new Promise((_, no) => { timer = setTimeout(no, 90000, new Error('OCR timed out')); })]);
    if (mine !== job) return;
    if (!text) throw new Error('no text');
    if (typed) {
      pending = text;
      $('use').hidden = false;
      setStatus('notApplied');
    } else {
      $('text').value = text;
      setStatus('read');
      fillBoxes(text);
      $('more').open = false;
    }
  } catch (e) {
    console.warn(e);
    worker?.then((w) => w.terminate(), () => {});
    worker = null;
    if (mine !== job) return;
    setStatus('failed');
    $('text').focus();
  } finally {
    clearTimeout(timer);
  }
}

for (const id of ['camera', 'file']) $(id).addEventListener('change', (e) => readPhoto(e.target));
$('text').addEventListener('input', () => { typed = true; clearResult(); });
$('use').addEventListener('click', () => {
  $('text').value = pending;
  fillBoxes(pending);
  pending = null;
  status = 'read';
  clearResult();
  $('text').focus();
});
$('photo').addEventListener('load', () => { $('photo-frame').hidden = false; }); // unreadable files stay hidden
$('check').addEventListener('click', show);
$('checkNums').addEventListener('click', showNumbers);
$('kind').addEventListener('change', () => { $('confirmed').checked = false; drawBoxes({}); });
$('type').addEventListener('click', () => {
  if (result || pending !== null) reset();
  go('text', { focus: false, instant: true }); // shown at once, so the keyboard can open
  $('text').focus({ preventScroll: true });
});
$('edit').addEventListener('click', () => {
  if (stack[at - 1] === 'text') return back('text');
  stack[at] = 'text'; // came straight from a sample: swap this entry for the text screen
  go('text', { push: false });
});
const fresh = () => { reset(); clearPhoto(); $('text').value = ''; draftSource = null; };
$('again').addEventListener('click', () => {
  if (at > 0) { onArrive = fresh; history.go(-at); } else go('scan', { push: false, then: fresh });
});
document.querySelector('.mark').addEventListener('click', (e) => { e.preventDefault(); $('again').click(); });
$('back').addEventListener('click', () => back(screen === 'result' ? 'text' : 'scan'));
$('langs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  lang = b.dataset.lang;
  try { localStorage.lang = lang; } catch { /* storage blocked */ }
  render();
});
$('speak').addEventListener('click', () => {
  const t = T[lang];
  const u = new SpeechSynthesisUtterance([t.words[result.verdict], message(result, lang), t.do[result.verdict], t.urgent, t.medical].join('. '));
  u.lang = VOICE_LANG[lang];
  u.voice = voice();
  speech.cancel();
  speech.speak(u);
});
$('shop').addEventListener('click', () => $('card').showModal());
$('card-say').addEventListener('click', () => {
  const u = new SpeechSynthesisUtterance(T[lang].card);
  u.lang = VOICE_LANG[lang];
  u.voice = voice();
  speech.cancel();
  speech.speak(u);
});
speech?.addEventListener('voiceschanged', () => { $('speak').hidden = !voice(); });
$('copy').addEventListener('click', async () => {
  let key = 'copied';
  try { await navigator.clipboard.writeText($('draft').value); } catch { $('draft').select(); key = 'select'; }
  $('copied').textContent = T[lang][key];
});
history.replaceState({ i: 0 }, '');
render();
if (location.hash === '#capture') document.documentElement.classList.add('capture');
if (location.hash === '#capture') window.__ors = { figure, go, setStatus, lang: (l) => { lang = l; render(); }, show: (key) => { reset(); clearPhoto(); $('text').value = SAMPLES[key] ?? key; show(); } };
navigator.serviceWorker?.register('sw.js').catch(console.warn);

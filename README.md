# ORS or Not?

Checks whether a drink or sachet label matches the WHO reduced-osmolarity ORS. Offline, deterministic, no dependencies, no AI in the verdict.

The app was built with AI assistance.

```js
import { parseLabel, check, message, complaintDraft } from './index.js';
const result = check(parseLabel(ocrText));
message(result, 'hi'); // 'en' | 'hi' | 'mr'
complaintDraft(result, { product, shop, date }); // string or null
```

Run tests with `node --test`.

Source: https://rehydrate.org/ors/expert-consultation.html

## Layouts

Read:
- Volume: "per 100 ml", "/L", "Each 200 ml contains", "Serving size: 200 ml", "Nutrition Facts (100ml)", "Dissolve/pour/empty ... into 1 litre".
- Sachets listing grams, optionally repeated as mmol ("... gives:"); repeats must agree.
- "Name (g) | value | %" rows.
- A "per 100 ml / per serve N ml" header with one row per line; both columns must agree.
- Ignored only as whole lines: listed brand headings, MRP, batch, mfg/expiry, net weight, storage, marketer (company ending Ltd/Limited/Laboratories/Pharmaceuticals, listed cities).

`cannot_tell`:
- Concentrates and dilution instructions.
- Salt or glucose about ten times the WHO amount.
- Contradicting amounts or columns, more than one volume basis, per-weight amounts.
- mmol figures with a preparation volume other than 1 litre.
- Unknown ingredients, brands, pack wording or table layouts, and sentences wrapped across lines (a `does_not_match` is still possible if the figures read are clearly out of range).

Tests use made-up label text, plus typed text from real Electral, Prolyte and ORSL packs.

## Test on real labels (30 December 2026)

Shopper photos of four products from [Open Food Facts](https://world.openfoodfacts.org) (photos CC BY-SA), cropped to the composition table. Read in headless Chromium, not on a phone. A small sample: it shows where the app fails, not how accurate it is in general.

| Product | Numbers filled from the photo (of 4) | Wrong numbers filled | Verdict after typing the pack's numbers |
|---|---|---|---|
| Electral ORS | 4 | 0 | matches |
| Prolyte ORS | 0 | 0 | matches |
| Oralyte ORS | 1 | 0 | matches |
| ORSL Plus drink | 0 | 0 | does not match |

- Before cropping, none of 12 full photos got a verdict; all said `cannot_tell`.
- The first version rejected correctly typed Electral and Prolyte text. That was a parser bug, now fixed and covered by tests.
- Photo reading is weak on coloured, glossy packs, so the app asks you to compare every number with the pack before it decides.
- On 30 December the live app was also tried on an Android phone: a Prolyte packet image matched after its numbers were confirmed, and the app still opened and read it in airplane mode.
- No user study yet.

## Limits

- Not medical advice. A match says nothing about a person's condition, the pack's contents, or how it was prepared.
- Only label text is read. OCR can be wrong in ways no parser detects, so compare with the pack.
- English ingredient names only. `matches` is allow-list based: any wording or amount not understood (including Hindi or Marathi lines) gives `cannot_tell`.
- "Sodium citrate" is read as trisodium citrate dihydrate. Glucose or dextrose of unstated form is checked as both anhydrous and monohydrate.
- Choices of this tool, not WHO rules: values within 2% outside a range are `cannot_tell`; implausibly high amounts are treated as misreads; the 38 g/L sugar cut-off.
- The Hindi and Marathi text should be reviewed by a native speaker.

## Web app

Three screens: scan (photo, upload, typed text or a sample), confirm the numbers or check the label text, and the verdict. The photo only suggests numbers; `numbers.js` gives `matches` only after you confirm them. The browser's back button walks back through them. A glass figure on the stage fills with liquid in the verdict's colour (green, violet or amber). Design notes are in `DESIGN.md`. It is a picture only and measures nothing; the app says so on the verdict screen.

- `body.js` draws the figure: one WebGL 1 fragment shader (ray-marched), no libraries. It lowers its resolution on slow phones, stops when the page is hidden or off screen, holds still under "reduce motion", and falls back to a flat 2D drawing without WebGL.
- Screen changes use the View Transitions API where the browser has it, and a short slide otherwise.
- Fonts: Anek Devanagari (Ek Type, SIL Open Font License, `fonts/OFL.txt`), self-hosted. The Devanagari file loads only when Hindi or Marathi is shown.
- The reasons list, the values table and the complaint draft label the 38 g/L sugar cut-off as this app's own limit, not a WHO figure.
- New Hindi and Marathi interface strings (back, change the text, check another label, the figure note, the sugar row) need the same native-speaker review as the rest.

`index.html` is a static, offline-capable app: serve the folder over HTTPS (for example GitHub Pages, any subpath). Label photos are read in the browser with the files in `vendor/` (tesseract.js 7, Apache-2.0; needs WebAssembly SIMD, otherwise type the text). Bump `VERSION` in `sw.js` after changing any precached file.

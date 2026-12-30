# ORS or Not? design notes

## Idea

The verdict is something you see happen, not a badge on a form. A glass figure stands in a sealed sachet window. When a label is checked, the figure fills with liquid in the verdict's colour. It is a picture only; the verdict screen says it measures nothing.

## Scene

Someone in a pharmacy aisle or at home with a sick child, on a mid-range Android phone, often in bright shop light. So the reading surface is light and calm, and the dark field is kept for the stage, where the figure needs contrast.

## Colour

- Stage field: `#0f2c52` deepening to `#091d38`, lit from behind the figure.
- Paper: `#eef3f2` (cool mineral, not cream), panels `#e2eae9`, lines `#c3d0d2`.
- Ink: `#0e2138`, secondary `#3a4d60`.
- Verdicts, each with a stage colour and a paper (text) colour:
  - Matches: `#2bd4a7` / `#0a6d55`. Liquid fills to the neck, clear, with rising sparkles.
  - Does not match: `#c99dff` / `#5b21a6`. A thick violet syrup that stays low, with sugar specks sinking. Violet, not red, so the figure never reads as blood.
  - Cannot tell: `#f2b233` / `#7a5200`. Half full and never quite still.
- Focus and caret: marigold `#f2b233` rings, teal caret.

The icon shape also changes per verdict (round, square, dashed), so colour is never the only signal.

## Type

Anek Devanagari (Ek Type, OFL), one variable family for Latin and Devanagari. Display at width 75 and weight 800 (pack lettering); body at width 100, weight 430. Devanagari headings get a taller line height so vowel signs are not clipped.

## Components

- **Stage:** crimped bottom edge and a heat-seal ribbing band, like a sachet seal. Graduation ticks on the right, with no numbers, because the figure measures nothing.
- **Sample sachets:** the three made-up samples, crimped at both ends.
- **Value tracks:** under each amount, the WHO range as a band and this label's amount as a mark. Sugar gets its own row, labelled as the app's own limit, not WHO's.
- **Buttons:** ink fill for the one main action per screen, 2px ink outline for the rest.

## Motion

- The focal moment: on the verdict, the figure drains and refills over about 1.5 s while the verdict word rises out of the stage.
- Screens change with the View Transitions API (the stage morphs, the sheet slides), or a short slide where that API is missing.
- Reduced motion: no turntable, no waves, levels settle at once, transitions are instant.
- The figure renders at about 30 fps, lowers its resolution on slow phones, and rests after a few seconds of no change.

## Wide screens

From 64rem the stage stands on the left as a fixed panel with a crimped right edge, and the sheet reads on the right.

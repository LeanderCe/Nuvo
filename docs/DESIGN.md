# Design

The look follows the team logo and the moodboard on Miro: https://miro.com/app/board/uXjVEHmYuzQ=/

## Logo and brand line

- Logo: `assets/brand/nuvo-logo.svg` (vector, traced from the team's banner `assets/brand/nuvo-logo-banner.png`). Wide, light sans wordmark with a three-colour line underneath: orange, blue, green. The wordmark uses `currentColor`, so it turns cream on dark and espresso on light backgrounds. The app imports it from `src/assets/nuvo-logo.svg`; the plan reads it from `assets/brand/`.
- Brand line: **"A team in your corner, every day."**
- The three areas, always in this order: **Fitness, Wellbeing, Nutrition** (one word; order changed by David on 9 Dec).
- Start screen: dark espresso with a warm glow from below, like the banner. Everything after it is light (linen).

## Moodboard

A calm, natural wellness brand. Linen and stone walls, deep espresso brown (the team t-shirts), olive and sage plants, fresh food colours, wood and daylight. White rounded app cards and a teal-to-green progress ring.

## Tokens

| Token | Hex | Use |
|---|---|---|
| Start screen | `#1F1510` + glow `#B98D60` | dark hero behind the logo |
| `--paper` | `#F5F0E8` | page background (linen) |
| `--card` | `#FFFDF9` | cards, chips, inputs |
| `--cream` | `#EFE7DC` | soft panels, chat input, codes |
| `--rule` | `#E6DDD0` | borders |
| `--ink` | `#33251C` | text, primary buttons, selected chips (espresso) |
| `--muted` | `#7D6A5B` | secondary text |
| `--sage` | `#6E7F52` | tagline, success, accents |
| `--teal` | `#3F9C86` | start of the progress ring gradient |
| Fitness / Marcus | `#E8956B` | coach colour (from the team spec) |
| Nutrition / Victoria | `#A9C08F` | coach colour |
| Wellbeing / Daniel | `#9FB4D6` | coach colour |
| Logo line | `#E5865E` `#91A9D7` `#9BB786` | the three segments under the wordmark |

All tokens are CSS variables at the end of `src/styles.css`. The printed plan uses its own copy in `server/template.ts`: the team's v8 plan template (Inter, espresso hero, coach modules with photos, opaque colours only). Its logo, italic font and drawings live in `assets/plan/` (drawings: `python3 assets/plan/src/export_art.py`).

## Type

- The logo is an SVG, not a font.
- **Inter** for all text. Headings at weight 650 with tight letter spacing.
- **Inter italic**: only the visitor's quote on the plan (v8 template, 9 Dec).

Fonts are embedded so the kiosk works offline. Do not switch to Google Fonts links in the app.

## Components

- Start screen: dark hero, logo, brand line, "Fitness · Nutrition · Wellbeing", one cream pill button.
- Questions: bold sans title, white rounded chips; selected chip turns espresso.
- Waiting screen: progress ring with the teal-to-sage gradient (no fake score).
- Result: plan preview on the left, chat card on the right.
- Chat: one chat, three emoji avatars in the order Marcus 💪, Victoria 🥗, Daniel 🌙, coach name in the coach colour, rounded bubbles, visitor bubbles in espresso, prompt-box style input.

## designs.here pieces that fit

Reference library: https://designs.here (github.com/designs-here/designs.here). Free unless marked PRO.

| Piece | Where it would fit |
|---|---|
| option-cards, segmented-control, slider, range-slider | answers, session length, scales, sleep times |
| text-field, field-states, input-affix, checkbox, toggle | name, age, height and weight, consent |
| stepper, progress-bar | the three stations, progress inside a station |
| dot-matrix, ai-orb | waiting screen, coaches typing |
| dither-wave, dappled-light, grain-glow | backgrounds for the start and waiting screens |
| avatar, prompt-box, badge, notice, toast, status-dot | chat and status messages |
| onboarding-form (PRO), ai-chat (PRO), dither-hero (PRO) | ready-made bases for the flow, the chat and the start screen |

## Rules

- Visitor text in English, short sentences, no em dashes.
- No health score on screen: the plan has no validated score, so we do not show one.
- Do not use photos from the moodboard in the app: they belong to other brands. Use our own or licensed images only.

## Poster style for the questions (David, 8 Dec 2026)

Based on the team's app screens for the posters. Pages stay cream-white; brown is the accent.

- **Answer cards** (`ChoiceCards` in `src/ui/Questions.tsx`) for every multiple-choice question: glass cards with a line symbol top left, a round check top right and the label at the bottom. Picked cards turn espresso with peach symbol and check. Cards fade in one after another, and pop when picked.
- **Pick slots**: multi questions with a max ("Pick up to 3") show dashed `+` slots on top that fill with the picked symbols.
- **Symbols**: lucide line icons, mapped per answer in `src/ui/icons.tsx` (`"<question id>:<value>"`). New answer without an entry = no symbol. Tracker cards use brand logos from `src/assets/trackers/`.
- **Header**: glass pills, plus a "% done" pill with a brown ring. **Footer**: round glass back button, espresso pill to continue.
- Small answers (yes/no, scales, habits, body parts) stay pills, in the same glass style.
- Start and idle screens stay dark espresso.

## Roller sliders (David, 8 Dec 2026)

- Every slider is a thin horizontal **roller** (`src/ui/Roller.tsx`): the fill is one brand gradient (peach to espresso) clipped at the thumb, so it gets darker the further you slide. Glass thumb, follows the finger, springs onto the nearest step. Keyboard: arrow keys.
- Rating screens with the same scale on every row (Sleep check, Stress check, Wellbeing check) use `RollerRows`: end labels left and right in small caps and the answer as a brown pill on the right. No glow line between rows (David took it out).
- Single questions on a scale (days per week, session length and so on) use the big roller with the answer above and tap labels below.

## Food dislike photo tiles (8 Dec 2026)

The "Anything you really don't like?" part of the diet screen (N4 / answer N8) shows 25 square close-up food photos in a 5x5 grid, with the name over the photo. Picked tiles get an espresso tint and a peach check, like the answer cards. Photos live in `public/food-tiles/<value>.jpg` (600x600, made with `food-tiles/process_photo.py` in the project files). Tile values are the `avoidKey`s in `content/foods.json`, so a picked food drops out of the plate examples; the picked names also go to the coaches (`foodsTheyDislike`) so they never suggest them.

## Slider numbers and liquid-glass thumb (8 Dec 2026)

Every roller thumb is a small liquid-glass bubble (translucent gradient, white rim, light blur). While dragging it grows and shows a number. Rating rows (Sleep check, Stress check, Wellbeing check) show 1 to 10 along the track. Single sliders (exercise days, training days, session length, meals, cooking time, nature time) show their real amount, such as 3 days or 45 min, so the number always matches the answer.

Update (8 Dec, later): "How do you eat?" (N4, answer cards with line symbols) and "Anything you really don't like?" (N8, photo tiles plus the allergies box, saved as N4text) are now two screens, back to back. Tiles the chosen diet already rules out are blurred and can't be tapped; the diet-to-food-tag table is `DIET_EXCLUDES` in `src/rules/nutrition.ts` (vegetarian: meat, fish, seafood; vegan: also eggs and dairy; pescatarian: meat; halal: pork; kosher: pork and shellfish). No emojis on any screen: station idle screens, sign-up ticks, chat avatars and chat suggestions use lucide line symbols.

## Start screen and check-in changes (8 Dec 2026, David)

- The intro page and the consent page are gone. The start screen now shows the concept line and a consent tick. Start stays see-through until the tick is set.
- Pressing Start plays the colour flow (`src/ui/burst.ts`): the three colours of the logo line melt into soft, blurred blobs that flow down and spread, blend into one orange, blue and green wash that fills the screen, then fade into the first question. Only transform and opacity animate, so it stays smooth on the iPads.
- Age: no "I'm under 16" button. An age under 16 shows "Sorry, we can't make you a plan today." on Continue, saves nothing, and goes back to the start after 6 seconds.
- The "What do you want from the next 8 weeks?" page is gone. The goals on the plan now come from the fitness (F1) and food (N1) main picks.
- Safety check has a "No to all" button. The sex question and the training place and sports questions use taller cards. Answer cards can show a photo (`"image"` on an option).
- "Preparing your plan" screen: big "Thank you, <name>." on the left, a gradient in the three coach colours rising from the bottom, and a ring with a percentage and a changing step line. The server sends no progress, so the ring eases towards 90 % and fills to 100 % when the plan is back (shown at least 2.5 s).
- Yes/No lists use the full width so the No column lines up with Continue; Yes/No chips have a fixed width.
- Food questions (N9, SCOFF): a row turns light green when Yes is picked and light blue when No is picked.
- "Where will you train?" (F6) shows David's five photos as tall cards across the page (`public/answer-photos/F6-*.jpg`). They are cropped to one shape and graded to the same brightness, warmth and saturation with `expo-prototype-edits/train-photos/grade.py` in the project files.
- Age question (C4) is a dial: the numbers sit on a large circle at the left edge, the chosen age is big and white with "years old" beside it, the neighbours fade out along the curve. Swipe up or down, scroll, use the arrow keys or tap a number. The page has a warm brown gradient background (after the "Health score" reference) that gets darker as the age goes up, so all text on this screen is white.
- "What sports do you enjoy?" (F7) uses photo cards too, 5 x 2, all in black and white with the same black point, white point and average brightness (David's photos, graded by `expo-prototype-edits/sport-photos/grade_bw.py` in the project files). Martial arts was added as an option.
- "What usually helps you unwind?" (B7) uses photo cards, 4 x 2, kept in colour but with one shared warm brown-to-cream tone and the same brightness (graded by `expo-prototype-edits/unwind-photos/grade_color.py`).
- Liquid glass pass (8 Dec): controls are glass (translucent gradient, white rim on top, blur + saturate) over warm page gradients; the primary button is espresso glass. Glass only on controls, never glass on glass, never lowered opacity on a glass element.
- Dark glass pages, spread through the flow so the look changes: C4 age, F3 strength experience, F8 barriers, F1 goal, N4 diet, B2 bedtimes, B8 time outdoors (`DARK_PAGES` in `src/App.tsx`). Cards there are clear glass with white, softly glowing symbols; the picked card turns light frosted (David's "primary goal" reference).
- Pill list (`"ui": "pills"`): one column of wide outline pills for short single answers (F3, N4, B8), after David's "Days per week" reference.
- Bedtimes (B2) are three time wheels in glass panels (24-hour clock, 5-minute steps): swipe, scroll or tap the number above or below.
- Start screen: soft pools of the logo colours (orange, blue, green) with Nuvo brown and a cream glow flow into each other like water (src/ui/FlowBg.tsx, a tiny canvas scaled up). Darker at the top and centre so the text stays readable (David, 9 Dec).
- Beta card (email screen): charcoal hero card that fades into brown with an ember glow at the bottom (same look as the beta card in the plan email), at the top of "Stay with your coaches". Live counter "X of 50 spots taken" from `/api/beta` (example.com test emails are not counted), progress bar, "I'm in" / "Not now". After a yes the card flips to "Beta tester No. N of 50" with a rolling number and the three coach dots. After "Not now", or when all 50 spots are taken, the launch-list row ("Tell me when Nuvo launches") gets a soft glow. After a beta yes that row folds into a one-line note.
- Name screen (C3): once the visitor pauses after typing their name, Marcus, Victoria and Daniel pop in from the left, bottom and right as glass cards with the poster avatars (public/coaches/) and one short hello each, like the morning check-in in the real app (src/ui/CoachHello.tsx). Optional voice: put public/coach-voices/fitness|nutrition|wellbeing.mp3 there and they play once in order.
- More liquid glass (David, 9 Dec): dark glass pages now also N6 Quick habits, N1 food goal, B3 Sleep check, B6 Stress check, B1 the 8-week vision. Light Nutrition and Wellbeing pages get slow coach-coloured light behind them so the glass has something to refract. Yes/No and habit answers sit in one glass capsule with an espresso drop for the picked one.
- Wellbeing checks get three different formats so they don't repeat (David, 9 Dec). Statements and answer scales are unchanged, so the scores are the same. Sleep check (ISI): one statement per glass card on about 3/4 of the screen, answered by tapping a moon (full = none, new moon = very severe); a glass cylinder on the left fills one layer per answer. Stress check (PSS, 1 to 10): the same cylinder cards in warm amber, one line icon per statement, answered with a 1 to 10 glass number row (David dropped the chat version). Wellbeing check (WHO-5): all five on one page, each with a picture that matches its statement: a face that smiles more, rough water turning calm, a battery filling up, a sun rising, a week calendar filling with highlights. Code: src/ui/CheckFormats.tsx, `ui: cards | pictures` in questions.json.
- (Removed 10 Dec, see DECISIONS.md) Night timeline (B10, before the Sleep check): the visitor drags a moon (when they fall asleep) and a sun (when they wake up) on a strip from their own lights-out to alarm (from B2). Not scored, plan "unused" (src/ui/NightTimeline.tsx).
- Height and weight (N2): two number dials like the age dial, on the light page in brown tones (src/ui/Questions.tsx NumDial). Height 130 to 220 cm, weight 35 to 200 kg.
- Name screen hello (9 Dec): the cards come in like iPhone notifications, left, right, left, about a third of a second apart: a soft spring with the blur clearing, no shake. Start screen logo is smaller (360 px).
- Night timeline shows hour marks along the strip.
- Fitness light pages use the same slow coach-coloured light and glass cards as Nutrition and Wellbeing (orange-led).
- Email screen: each Yes or I'm in press fires a small confetti blast in brand colours, shot upward from that button (src/ui/confetti.ts). Reduced motion turns it off.
- Coach photos are on flat Nuvo coach colours (public/coaches/*.jpg).
- Cover screen before each coach's part (src/ui/Cover.tsx, Yannik's idea, restyled by David 9 Dec): the water flow from the start screen in that coach's colours, one liquid glass card with a line symbol (Dumbbell, Apple, MoonStar), "Part N of 3", the coach photo chip, two-line headline and Continue. Shown once per part on one device and on iPad 1 before Fitness; on iPad 2 and 3 the start screen (same flow colours) is the cover.
- Selection hints use one style: "Select all that apply.", "Select up to N.", "Select one." (Yannik).
- Coaches are Marcus (Fitness), Victoria (Nutrition) and Daniel (Wellbeing) since 9 Dec (David asked for more formal, mature names; Daniel has a new photo on the wellbeing blue).
- Sign-up confetti is bigger and slower (120 pieces, about 3 s, with a gentle sway; David 9 Dec).
- The email and opt-in screen (L1) is the last screen before the plan is built, with no coach line above it (David, 9 Dec).


## iPad held upright (9 Dec 2026)
Every screen is checked at 820 x 1180 (iPad 10th gen) and 1024 x 1366 (iPad Pro 12.9), besides landscape. In portrait the height and weight dials stack, and the result page shows the plan above the chat. `PORTRAIT=1 npx tsx scripts/e2e-stations.ts` runs the three iPads upright.
- Sleep check cards: one lucide line symbol per ISI item, answers as numbered circles 0 to 4 with the label under them, one row of five (David, 10 Dec: symbols or numbers, no moons).

## Design review fixes (10 Dec 2026)

- Coach line above each question: a dot in the coach colour, the name in ink (the pale coach colours were about 2:1 on linen).
- Every question title sits at the top of the page.
- Header: all three parts as pills on every iPad, the current one outlined.
- Beta teaser pill (`BetaTease` in `src/ui/Cover.tsx`): dark glass pill with a flask symbol and the live count, on the station start screens and end-of-section pages.
- End-of-section pages: a soft glass line with what the coach now knows, and a small "Staff: next visitor" button in the bottom right corner.
- Flow background (src/ui/FlowBg.tsx: start screen, cover screens, iPad 2/3 start): about twice as fast with a bit more travel since 11 Dec (David: it looked too still). `SPEED` and `AMP` at the top of the file.

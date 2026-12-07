# Design

The look follows the team moodboard on Miro: https://miro.com/app/board/uXjVEHmYuzQ=/

What the moodboard says, in short: a calm, natural wellness brand. Linen and stone walls, deep espresso brown (the team t-shirts), olive and sage plants, fresh food colours, wood and daylight. The stand renders show a big serif "Nuvo" wordmark, the line "Track. Improve. Live better.", white rounded app cards and a teal-to-green progress ring.

## Tokens

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#F5F0E8` | page background (linen) |
| `--card` | `#FFFDF9` | cards, chips, inputs |
| `--cream` | `#EFE7DC` | soft panels, chat input, codes |
| `--rule` | `#E6DDD0` | borders |
| `--ink` | `#33251C` | text, primary buttons, selected chips (espresso) |
| `--muted` | `#7D6A5B` | secondary text |
| `--sage` | `#6E7F52` | tagline, success, accents |
| `--teal` | `#3F9C86` | start of the progress ring gradient |
| Fitness / Max | `#E8956B` | coach colour (from the team spec) |
| Well-being / Lena | `#9FB4D6` | coach colour |
| Nutrition / Sam | `#A9C08F` | coach colour |

All tokens are CSS variables at the end of `src/styles.css`. The printed plan uses its own copy in `server/template.ts` (from the Jonas sample).

## Type

- **DM Serif Display** (OFL, embedded as base64 in `src/fonts.css` and `server/fonts.css`, licence in `docs/licenses/`): the "Nuvo" wordmark, the start screen, question titles, big headings.
- **Inter**: everything else.
- **Fraunces italic**: only the visitor's quote on the plan.

Fonts are embedded so the kiosk works offline. Do not switch to Google Fonts links in the app.

## Components

- Start screen: wordmark, sage tagline, serif headline, one round espresso button.
- Questions: serif title, white rounded chips; selected chip turns espresso.
- Waiting screen: progress ring with the teal-to-sage gradient (no fake score).
- Result: plan preview on the left, chat card on the right.
- Chat: one chat, three emoji avatars (Max 💪, Lena 🌙, Sam 🥗), coach name in the coach colour, rounded bubbles, visitor bubbles in espresso, prompt-box style input.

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

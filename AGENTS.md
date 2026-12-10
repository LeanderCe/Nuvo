# AGENTS.md: start here (for Claude, ChatGPT, Cursor and other AI tools)

This file tells an AI assistant how to work on this repo. Humans: read `README.md` first, then this file.

## What this project is

Nuvo is a health coaching startup idea from a CODE University Berlin team. This repo is the **Expo Day demo** (Friday 11 Dec 2026). It runs locally on one laptop at the stand:

1. A visitor answers about 12 minutes of questions in three stations: Fitness, Wellbeing, Nutrition (always in this order since 9 Dec; Nutrition is last and ends with the plan).
2. Optionally they connect a wearable through Junction. Most visitors will not have one.
3. They get a printed 8-week plan on one double-sided A4 sheet.
4. They can chat with three AI coaches in one group chat: Marcus (Fitness), Daniel (Wellbeing), Victoria (Nutrition). For every message the coach whose topic it is answers.

Long term the product moves to an EU-hosted model (for example Mistral) and a Supabase + MCP data layer. See `docs/ROADMAP.md`.

## Golden rules (do not break these)

1. **Rules decide, the AI only writes.** Every number in a plan (sets, reps, sleep window, caffeine cut-off, calories, protein) and every safety decision comes from `src/rules/` and `src/safety/`. The AI writes sentences around those numbers. Never let the AI invent a number, dose, calorie target or diagnosis.
2. **Everything a visitor sees is in English.** Short, plain sentences. No em dashes. Write "Wellbeing" as one word, and name the three areas in the order Fitness, Wellbeing, Nutrition. No emojis in the printed plan; at most one small emoji per chat message.
3. **The coaches never say they are Claude or made by Anthropic.** They are "Nuvo's AI coaches" and say honestly that they are AI if asked.
4. **Health topics only.** Off-topic questions get a polite refusal. Crisis messages always get the fixed reply with TelefonSeelsorge 0800 111 0 111 and 112 (`CRISIS_REPLY` in `server/ai.ts`).
5. **Screening results stay private.** They may print on the plan but never appear on screen or in the chat (the screen is public at the stand).
6. **Knowledge needs a source.** Anything added to `knowledge/coach-knowledge.md` must name a reputable source (NHS, WHO, DGE, EFSA, peer-reviewed reviews). Put the details in `knowledge/research-notes.md`.
7. **Never commit secrets.** API keys live only in `.env` (gitignored). `.env.example` shows the names.
8. **The app must keep working without the internet.** If the AI or Junction fails, rule texts and rule chat answers take over. Keep it that way.

## Where to change what

| You want to change | Edit | Then |
|---|---|---|
| A question or answer option | `content/questions.json` (set `"plan": core/detail/unused`) | `npm run check`, click through once with `?review=1` |
| Exercises, foods, parks | `content/*.json` | `npm run pdf:personas`, look at `out/*.pdf` |
| How plans are calculated | `src/rules/*.ts`, `src/safety/index.ts` | add or update a test in `tests/rules.test.ts` |
| What the coaches know | `knowledge/coach-knowledge.md` (+ source in `research-notes.md`) | `npx tsx scripts/chat-battery.ts` |
| How the coaches behave and talk | `knowledge/coach-rules.md` | `npm run ai:check -- student chat` |
| AI checks, prompts, offline answers | `server/ai.ts` | `npm run ai:check`, `npm test` |
| Screens and look | `src/ui/*.tsx`, `src/App.tsx`, `src/styles.css`, rules in `docs/DESIGN.md` | `npx tsx scripts/e2e-ui.ts` |
| The printed plan layout | `server/template.ts` | `npm run pdf:personas`, both pages must fit |
| API routes, printing, staff page | `server/index.ts` | `npx tsx scripts/e2e-staff.ts` |
| Wearables | `server/junction.ts`, `src/ui/Wearable.tsx` | test on the laptop with a real key |

## How to check your work

```bash
npm run keys                       # paste Claude key and Gmail login into .env, tested at once
npm run doctor                     # on the stand laptop: keys, Gmail, Chrome, printer, server
npm run screenshots                # poster screenshots into out/screenshots (run on the Mac for Apple emojis)
npm run check                      # typecheck + unit tests, must pass before every push
npm start                          # then in a second terminal:
npx tsx scripts/e2e-ui.ts          # full visitor flow in Chrome
TRACKER=none npx tsx scripts/e2e-ui.ts
npm run pdf:personas               # every persona must say "fits" (2 pages)
```

Scripts that call the AI (`ai:check`, `chat-battery`, `render-personas --ai`, `load-test`) need `ANTHROPIC_API_KEY` in `.env` and cost a little money.

## Read before bigger changes

- `docs/ARCHITECTURE.md`: how the pieces fit, data flow, API routes
- `docs/HOW-THE-AI-WORKS.md`: prompts, checks, fallbacks, chat routing
- `docs/DECISIONS.md`: why things are the way they are
- `docs/DESIGN.md`: colours, fonts, components (based on the team moodboard)
- `docs/OPEN-POINTS.md`: known gaps and risks
- `input/developer-spec-11-dec.pdf`: the team's original spec (source of the rules)

## Working style

- Small, focused changes. One topic per commit, written in English, present tense ("Add …", "Fix …").
- Work on a branch and open a pull request into `main`. CI runs `npm run check`.
- When you change behaviour, update the matching doc in `docs/` in the same commit.
- If a rule from the spec seems wrong, do not silently change it: write it down in `docs/DECISIONS.md` and ask the team.

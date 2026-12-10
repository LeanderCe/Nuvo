# Architecture

## The big picture

```
Browser (laptop or 3 iPads)            Laptop server (Fastify, port 8787)                    Outside
─────────────────────────              ─────────────────────────────────────                 ───────
src/App.tsx  questions ─── PUT answers ──► server/index.ts ── SQLite data/nuvo.db
src/ui/Wearable.tsx ────── link/code ────► server/junction.ts ─────────────────────────────► Junction API (EU sandbox)
                          POST finish ───► src/rules/plan.ts  (numbers + safety, no AI)
                                           server/ai.ts       (personal sentences) ────────► Claude API
                                           server/template.ts (A4 HTML) → server/pdf.ts (Chrome → PDF) → lp → printer
src/ui/Result.tsx  chat ── POST chat ────► server/ai.ts coachReply() ─────────────────────► Claude API
                                           (offlineReply() if the AI is off or fails)
```

## One visitor, step by step

1. **Start.** `POST /api/session` creates a 3-digit pass number. The browser remembers it in `sessionStorage`, so a reload does not lose anything.
2. **Questions.** `content/questions.json` defines every question in visitor order: check-in C1 to C9, Fitness F1 to F8, Nutrition N1 to N9, Wellbeing B1 to B9. `src/ui/Questions.tsx` renders them by `input` type. Answers are saved with `PUT /api/session/:pass/answers` after every step.
3. **Wearable (optional).** `src/ui/Wearable.tsx` offers: a QR code to sign in on the visitor's own phone (or the same link by email, or a popup on the iPad), a one-time code for Apple Health (Vital Connect app), manual entry of three numbers, or staff demo data. `server/junction.ts` turns 7 days of data into averages (`weekNumbers`).
4. **Finish.** `POST /api/session/:pass/finish`:
   - `buildPlan(answers)` in `src/rules/plan.ts` makes the full `PlanData` (types in `src/types/index.ts`). This is pure, fast and tested.
   - `personalisePlan()` in `server/ai.ts` asks the AI for the intro, three "because" lines and the chat welcome messages. Every text is checked; if anything fails, the rule text stays.
   - Declined consent or under 16: a sample plan instead.
   - Every question except consent, age and the PAR-Q check can be skipped.
5. **Plan.** `GET plan.html` (preview), `GET plan.pdf`, `POST print`. `server/pdf.ts` renders with Chrome and tries cut levels 0 to 4 until both A4 pages fit.
6. **Chat.** `POST /api/session/:pass/chat` with `{ message, to? }`. `to` is the coach the visitor tapped (fitness, nutrition, wellbeing). Exactly one coach answers. See `docs/HOW-THE-AI-WORKS.md`.
7. **Stay in touch.** "Finish" on the result opens "Email me my plan as a PDF" and the optional waitlist, beta and research sign-ups. `POST /api/session/:pass/feedback` stores the email only if a box is ticked. The plan email goes out in the background through `server/mail.ts` (Gmail SMTP); the `mails` table tracks sent and failed. Its design and copy live in `server/mail-template.ts` (HTML with inline coach photos, plus a plain-text version). It changes with the visitor's beta answer: "Beta tester No. N of 50" if they said yes, a "Save my spot" reply button while spots are left, no beta card when full. Preview all three without sending: `npx tsx scripts/preview-mail.ts` (writes `out/mail/`).
8. **End of day.** Staff press "Delete all visitor sessions" on `/staff` (PIN). This also deletes the visitors' Junction users.

## Folders

| Path | What |
|---|---|
| `content/` | Questions, exercises, foods, parks. Plain JSON, no code. |
| `knowledge/` | What the coaches know (`coach-knowledge.md`) and how they behave (`coach-rules.md`). Both go into every AI call as the system prompt. `research-notes.md` holds the sources. |
| `src/rules/` | `fitness.ts`, `wellbeing.ts`, `nutrition.ts`, `plan.ts`: the plan logic from the spec. |
| `src/safety/` | Scale scores (PAR-Q+, ISI, PSS-4, WHO-5, SCOFF), flags and the referral lines. |
| `src/ui/`, `src/App.tsx` | The kiosk screens (React). |
| `server/` | API (`index.ts`), AI (`ai.ts`), Junction (`junction.ts`), plan HTML (`template.ts`), PDF (`pdf.ts`). |
| `fixtures/personas.ts` | Six test visitors used by tests and scripts. |
| `tests/` | Unit tests for rules, safety, offline chat (Vitest). |
| `scripts/` | End-to-end clicks, load test, chat battery, PDF rendering. |
| `docs/` | Everything written down. Start with `docs/README.md`. |
| `input/` | The team's spec, the Jonas sample plan and the pitch. Reference only. |

## API routes

| Route | What |
|---|---|
| `GET /api/health` | Is the AI on, is Junction configured |
| `POST /api/session` | New visitor (or join an existing pass in station mode) |
| `GET /api/session/:pass` | Answers, plan and chat of a visitor (used after a reload) |
| `PUT /api/session/:pass/answers` | Save answers |
| `POST /api/session/:pass/finish` | Build the plan |
| `GET /api/session/:pass/plan.html` / `plan.pdf` | Preview / PDF |
| `POST /api/session/:pass/print` | Print double-sided with `lp` |
| `POST /api/session/:pass/chat` | One coach reply |
| `POST /api/session/:pass/feedback` | Sign-ups after the plan (waitlist, beta, research) |
| `POST /api/session/:pass/junction/link` (`phone: true` adds a QR SVG), `/email`, `/code`, `/demo`; `GET /status` | Wearable connection |
| `GET /api/sample.pdf` | Sample plan |
| `GET /api/qr/:id` | QR codes from a fixed allow-list |
| `GET /staff`, `GET /api/staff`, `POST /api/admin/wipe` | Staff page (needs `STAFF_PIN`) |

## Data

SQLite in `data/nuvo.db` (gitignored):
- `sessions`: one row per pass: answers, plan, chat, Junction user id, timestamps. Deleted at the end of each day.
- `stats`: anonymous counts (goals, tracker type, minutes). No names.
- `contacts`: waitlist and beta sign-ups that visitors chose to leave.
- `feedback`: kept for old rows; the kiosk no longer asks for a score or price.

## Modes

- `http://localhost:8787/`: everything on one device.
- `?station=1|2|3`: three devices (1 = check-in + Fitness, 2 = Nutrition, 3 = Wellbeing, then plan, chat and "Before you go"); the visitor carries the pass number from one station to the next.
- `AI_ENABLED=false`: no AI at all, everything from rules.

## Leads

`contacts` holds one row per visitor code: name, email, beta, waitlist, more_questions (column `research`), tracker. Written on every answer save (`saveContact` in `server/index.ts`). Export: `GET /api/admin/contacts.csv?pin=…`. Auto-print setting: `settings` table, `POST /api/admin/autoprint`.

## Three iPads

`?station=1|2|3` splits the flow: 1 = check-in, wearable, Fitness (creates the code), 2 = Wellbeing, 3 = Nutrition, sign-up and the result (order Fitness, Wellbeing, Nutrition since 9 Dec). `POST /api/session` with `mustExist: true` (iPad 2 and 3) refuses unknown codes. Finished parts are stored in the answers as `_done`. Test: `scripts/e2e-stations.ts`.

## Question tags

Every question in `content/questions.json` has `"plan"`:

- `core`: the plan or a safety rule needs it. No skip button.
- `detail`: it only fine-tunes one line on the plan. Can be skipped.
- `unused`: not used in the plan at all (asked for research). Can be skipped.

Open the kiosk with `?review=1` to see the tag on every question while clicking through.

# Nuvo Expo Demo

Local demo for the CODE University Expo Day (Friday 11 Dec 2026).

Visitors answer a short consultation with three coaches (fitness, well-being, nutrition), connect their wearable, and take home a printed 8-week plan on one double-sided A4 sheet. After printing they can chat with their three coaches in a group chat.

## How it works in one picture

```
iPad / laptop browser ──► local server (laptop) ──► rules engine ──► PlanData ──► A4 PDF ──► printer
                                 │                       ▲
                                 ├── Junction API ───────┘ (sleep, steps, resting heart rate)
                                 └── Claude API: personal texts + coach chat
                                      (system prompt = knowledge/coach-rules.md + knowledge/coach-knowledge.md)
```

- **Every number and safety decision** comes from the rules engine in `src/rules` and `src/safety` (follows the developer spec). The AI never decides calories, protein, training load or referrals.
- **Claude** only writes the short personal texts (intro and the three "why" lines) and the chat replies. Output is checked before it is used (length, no new numbers, no medical or supplement talk, no "Claude"). If a check fails or the API is slow or down, the plan uses the rule texts and still prints.
- See `docs/HOW-THE-AI-WORKS.md`.

## Run it on the laptop

Needs Node 22+ and Google Chrome (used to make the PDF).

```bash
git clone https://github.com/LeanderCe/Nuvo.git && cd Nuvo
npm install
cp .env.example .env        # then put the two keys in .env
npm start                   # builds the app and starts http://localhost:8787
```

- All stations on one device: `http://localhost:8787/`
- Three iPads on the booth Wi-Fi: `http://<laptop-ip>:8787/?station=1` (check-in + fitness), `?station=2` (well-being), `?station=3` (nutrition + sign-ups + plan). They share the session through the pass number.
- Development with hot reload: `npm run dev` (web on 5173, API on 8787).

### .env

| Key | What |
|---|---|
| `JUNCTION_API_KEY` | Sandbox EU key, starts with `sk_eu_` |
| `JUNCTION_BASE_URL` | `https://api.sandbox.eu.junction.com` |
| `ANTHROPIC_API_KEY` | Claude API key |
| `ANTHROPIC_MODEL` | default `claude-sonnet-5-5` |
| `AI_ENABLED` | `false` switches all AI off (rules only) |
| `PRINTER` | CUPS printer name; empty = default printer |
| `STAFF_PIN` | PIN for the staff page at `/staff` (default 2580, change it) |
| `WAITLIST_URL` | URL for the waitlist QR code on the plan |
| `CHROME_PATH` | only if Chrome is not in the usual place |

## Useful commands

```bash
npm test                          # rules + safety tests (4 personas from the spec)
npm run pdf:personas              # PDFs for all personas into out/
npx tsx scripts/render-personas.ts --ai   # same, with Claude texts
npm run ai:check -- student chat  # Claude texts + chat guardrail tests
npx tsx scripts/e2e-ui.ts         # clicks through the whole app in Chrome (server must run)
TRACKER=none npx tsx scripts/e2e-ui.ts   # same, visitor without a tracker
npx tsx scripts/e2e-apple.ts      # screenshot of the Apple Health code step (Junction mocked)
npx tsx scripts/load-test.ts      # 20 visitors at the same time (N=… to change)
npx tsx scripts/e2e-reload.ts     # reload mid-flow: the visitor keeps their place
npx tsx scripts/e2e-staff.ts      # staff page with PIN
npx tsx scripts/chat-battery.ts   # 18 typical visitor questions to the coaches, for review
curl -X POST localhost:8787/api/admin/wipe   # delete all sessions (also deletes Junction users)
```

## Folders

| Folder | What | Owner |
|---|---|---|
| `content/` | All questions, exercises, foods, places. Edit texts here. | Leander / team |
| `knowledge/` | What the AI coaches know and how they behave. Sent with every Claude call. | Leander |
| `src/rules`, `src/safety` | Plan rules and safety flags | infra |
| `src/ui`, `src/App.tsx`, `src/styles.css` | Screens | design |
| `server/` | API, Claude, Junction, PDF template, printing | infra |
| `fixtures/` | Test personas | shared |
| `docs/` | Decisions, plan, open points | shared |
| `input/` | The team's spec, sample plan, pitch | reference |

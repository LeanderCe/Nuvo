# Open points for Mon 7 Dec

## 1. Test Junction on the laptop (first thing)
The build machine could not reach Junction, so `server/junction.ts` is written from the API reference but **not tested yet**.
- Start the app, pick Garmin or Oura. A QR code should appear. Scan it with a phone, sign in, check the iPad shows "Connected" with numbers.
- Also try "Email me the link instead" once (needs Gmail in `.env`).
- Offline test of both ways: `npx tsx scripts/fake-junction.ts`, then start Nuvo with `NUVO_TEST=1 JUNCTION_API_KEY=fake JUNCTION_BASE_URL=http://localhost:8799 MAIL_DRY_RUN=1` and run `npx tsx scripts/e2e-phone-connect.ts`.
- Tap **Staff: use demo data** once: this checks the key, user creation and data reading in one go.
- If something fails, the error text is shown on screen. Send it to Claude.

## 2. WHOOP needs extra setup
Why the WHOOP link page stays white (checked in the Junction docs on 7 Dec):
- Junction has **no default WHOOP app**. WHOOP is a "BYOO only" provider: Bring Your Own OAuth. Garmin, Oura, Fitbit (Google Health) and Polar work with Junction's default app, so they open fine.
- Without our own WHOOP credentials in Junction, the link page has nothing to start the WHOOP login with.
- The docs say WHOOP BYOO is on the Launch plan and up. The pricing page says Launch costs $300 a month and lists custom OAuth credentials under Enterprise. Check in the dashboard whether our free sandbox team can set it up.

To fix it:
1. WHOOP developer dashboard (developer-dashboard.whoop.com): create a team and an app, scopes for sleep, recovery and cycles. Up to 10 WHOOP members work without WHOOP's review.
2. Junction dashboard: Config > Custom Credentials > "Setup" next to WHOOP V2. Enter the WHOOP Client ID and Client Secret. Use the redirect URL Junction shows there in the WHOOP app.
3. In `.env` set `JUNCTION_WHOOP=1` and restart. The "Connect WHOOP" button comes back.

Without step 2 the app keeps the button hidden and WHOOP users type their three numbers.
Second option: call the WHOOP API directly from `server/` with our own WHOOP app. Not built yet.

## Questions not used in the plan
B6 is tagged `unused` (N7 was removed on 9 Dec); C3, F7, N3, N5, N8, B7, B8 only fine-tune one line. Open the kiosk with `?review=1` to see the tags. The team decides whether to keep them for research or cut them to save time.

## 3. Apple Watch / Apple Health
Checked in Junction's docs (Dec 2026): Apple Health works **without our own iOS app**. The visitor installs Junction's free iOS app "Vital Connect", allows Health access and types a one-time code that our app shows. Data then syncs to Junction.
- The screen now shows a QR code to the App Store and the code. Each code works once.
- Not checked yet: whether the app accepts codes from the EU sandbox. Test with one iPhone.
- Realistic at the stand: about a minute per person, plus the first sync. For most Apple users the faster way is the manual numbers. The screen tells them where to find them in the Health app.

## 4. Printer
`Print my plan` sends the PDF to the default printer with `lp` (double-sided). Set `PRINTER=` in `.env` if needed. The **PDF** button always works as a fallback.

## 5. Not built yet (on purpose, ask if needed)
- Sending the plan by email (the box was removed until this is built).
- Station mode (three devices) is click-tested end to end.

## 6. Licences of the questionnaires (for later, not for the expo)
From the research (`content/scales-official.md`): ISI needs a licence from Mapi Research Trust; PSS-4 permission is free via Mapi; PAR-Q+ may only be copied as the whole form; WHO-5 is free for non-commercial use. Fine for a free expo demo, must be sorted before a paid app.

## 7. Keys
Both API keys were shared in the chat. After the expo: delete the Claude key in the Anthropic console and rotate the Junction key.

## 8. Most visitors will have no tracker
That path is fully supported and tested. Without a tracker the plan uses the bed and wake times from the questions as the sleep baseline, and the chat never asks for watch data. See persona `noWatch` (Marcus) in `out/noWatch.pdf`.

## 9. If the internet is slow or down
- Plan: the rules build it in under a second. The AI texts have a 20 s limit, then the rule texts are used.
- Chat: if the AI fails, the right coach answers from the plan with a fixed reply (coffee time, stress tool, protein, first session, pain and crisis lines).
- Tested: 20 visitors at the same time (about 22 s in total, all with AI texts and PDF), and a full run with `AI_ENABLED=false`.

## 10. Staff page
`/staff` with a PIN (`STAFF_PIN` in `.env`, default 2580: change it). Shows visitors and plans, reprints a plan, and deletes the day's sessions. Press "Delete all visitor sessions" at the end of each expo day, because the printed plan promises it. The delete button was open to anyone on the Wi-Fi before; it now needs the PIN too.

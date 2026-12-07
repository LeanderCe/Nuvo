# Open points for Mon 7 Dec

## 1. Test Junction on the laptop (first thing)
The build machine could not reach Junction, so `server/junction.ts` is written from the API reference but **not tested yet**.
- Start the app, pick a tracker, tap **Connect**. The Junction window should open.
- Tap **Staff: use demo data** once: this checks the key, user creation and data reading in one go.
- If something fails, the error text is shown on screen. Send it to Claude.

## 2. WHOOP needs extra setup
Junction's docs say WHOOP is "Bring Your Own OAuth only": you need your own app in the WHOOP developer dashboard, entered in Junction under Config > Custom Credentials. Junction lists this for its paid plans (Launch and up). WHOOP also limits unapproved apps to 10 members.
Options:
- Check if the sandbox lets you add the WHOOP credentials (you said you have wearable API keys).
- If not: WHOOP visitors use the manual numbers (works today) or demo data.
Other trackers (Oura, Garmin, Fitbit via Google Health, Polar) should work in the sandbox without this. Garmin sends history slowly, so the manual numbers are the fallback there.

## 3. Apple Watch
The app creates a code for the **Junction Connect** iOS app (App Store: "Vital Connect"). Test it with one iPhone. If it does not work in the sandbox, Apple users type their numbers.

## 4. Printer
`Print my plan` sends the PDF to the default printer with `lp` (double-sided). Set `PRINTER=` in `.env` if needed. The **PDF** button always works as a fallback.

## 5. Not built yet (on purpose, ask if needed)
- Sending the plan by email (S2 is stored, nothing is sent).
- Staff screen UI (the data is at `/api/staff`).
- Station mode across three iPads is built but only the single-device flow was click-tested.

## 6. Licences of the questionnaires (for later, not for the expo)
From the research (`content/scales-official.md`): ISI needs a licence from Mapi Research Trust; PSS-4 permission is free via Mapi; PAR-Q+ may only be copied as the whole form; WHO-5 is free for non-commercial use. Fine for a free expo demo, must be sorted before a paid app.

## 7. Keys
Both API keys were shared in the chat. After the expo: delete the Claude key in the Anthropic console and rotate the Junction key.

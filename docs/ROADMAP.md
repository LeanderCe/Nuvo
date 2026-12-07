# Roadmap

## Done (6 and 7 Dec)

- Rules engine from the spec (training, sleep, nutrition) with safety flags and tests
- Knowledge and coach rules for every AI call, checked against sources
- AI texts on the plan and a group chat where the right coach answers, with checks and offline fallback
- Kiosk app: one device or three stations, wearable step, sign-ups, plan preview, printing, staff page
- Two-page A4 plan in the Jonas design, fits itself to two pages
- Moodboard look for the app, the plan header and the team deck
- Tested: full flow, no tracker, three stations, reload, 20 visitors at once, AI switched off

## Before Expo Day (Fri 11 Dec)

- [ ] Run on the laptop and test Junction with a real watch (`docs/OPEN-POINTS.md`)
- [ ] Test Apple Health with one iPhone
- [ ] Test the printer, double-sided
- [ ] iPads: same Wi-Fi as the laptop, home screen app, Guided Access (`docs/IPAD-SETUP.md`)
- [ ] Change `STAFF_PIN`
- [ ] Team feedback on questions, plan texts and chat
- [ ] Dress rehearsal: 5 to 10 full runs, three-station mode included

## After Expo Day

- Data layer: wearables to Supabase, synced daily
- MCP server so the coaches can look up a user's own data
- EU-hosted model (for example Mistral) instead of Claude, same knowledge files and checks
- Logged-in app instead of a kiosk; the coach answers with the user's data and names a source

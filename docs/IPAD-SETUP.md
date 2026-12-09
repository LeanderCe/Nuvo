# Running the stand on iPads

The laptop is the server. The iPads only open the app in Safari. Printing, the AI and Junction all run on the laptop.

## Setup (10 minutes)

1. Laptop and all iPads join the **same Wi-Fi**. Expo or uni Wi-Fi often blocks devices from seeing each other. Safest: bring a small travel router, or use an iPhone hotspot for all devices. Test this before Friday.
2. On the laptop run `npm start`. The terminal prints the addresses for the iPads, for example:
   `iPads on the same Wi-Fi: one device http://192.168.1.23:8787 | stations http://192.168.1.23:8787/?station=1 ...`
3. The first time, macOS asks whether "node" may accept incoming connections: click **Allow**.
4. On each iPad open Safari and type the address:
   - Three iPads, one per area:
     - **iPad 1** `?station=1`: start, check-in, wearable and Fitness with Marcus. Shows a big 3-digit **code** at the start and again at the end.
     - **iPad 2** `?station=2`: the visitor types the code, then Wellbeing with Daniel.
     - **iPad 3** `?station=3`: the visitor types the code, then Nutrition with Victoria. At the end: the plan, the PDF and the coach chat.
   - One iPad does everything: the address without `?station`.
5. In Safari tap Share, then **Add to Home Screen**. Open Nuvo from the home screen: it runs full screen without the address bar.
6. Lock each iPad to the app: Settings, Accessibility, **Guided Access** on, set a code. Open Nuvo, triple-click the top button, Start. Visitors can then not leave the app.
7. Settings, Display & Brightness, **Auto-Lock: Never**, and keep the iPads charging.

## Good to know

- Each screen resets after 3 minutes without a tap.
- If an iPad reloads, the visitor keeps their place.
- The staff page `http://<laptop-ip>:8787/staff` works from any iPad or phone (PIN from `.env`).
- If the laptop's IP changes (new Wi-Fi), the iPad addresses change too. Re-add the home screen icon.
- Wearables: the iPad shows a QR code. The visitor signs in on **their own phone**, the iPad updates by itself. Or "Email me the link instead". The phone does not need the stand Wi-Fi: the sign-in happens at Junction. Only the last "Done" page loads from the laptop, so on mobile data it may not open. That is fine, the connection still worked. Not yet tested with a real watch: try it once before Friday.
- "Sign in on this iPad" still opens the brand's page in a new Safari tab.

## How the code works (three iPads)

- iPad 1 makes a new 3-digit code (100 to 999) for every visitor. It is the same code that is printed on the plan and shown on the staff page.
- iPad 2 and 3 only accept a code that iPad 1 created. A wrong code shows: "We can't find code …".
- All answers are saved on the laptop under that code, so iPad 3 builds one plan from all three parts.
- Someone skips an iPad (for example goes from iPad 1 straight to iPad 3): the iPad says which part is missing. The visitor can answer those questions right there, or go back.
- Lost the code? Open the staff page: the newest codes are at the top with their names.
- Codes and answers are deleted with the daily wipe on the staff page.
- Visitors without consent or under 16 get the sample plan. iPad 2 sends them on, iPad 3 shows the sample.

## Test with three iPads (8 Dec, 11:00)

1. Laptop: `git pull`, `npm install`, `npm start`. Check that the terminal shows "AI key OK." and "Email on".
2. Open the three addresses from the terminal on the three iPads (`?station=1`, `?station=2`, `?station=3`).
3. One person walks through: iPad 1 (note the code), iPad 2 (type the code), iPad 3 (type the code). The plan on iPad 3 must show answers from all three parts, for example the training days, the food you avoid and your bedtime.
4. Try a wrong code on iPad 2. Then try going from iPad 1 straight to iPad 3.
5. Two or three people at once: does it feel better than one iPad, or do people wait? If it feels worse, use one iPad per visitor (the address without `?station`). Nothing else changes.
6. On the laptop, without iPads: `npx tsx scripts/e2e-stations.ts` runs the same test in three browser windows.

## Leads, email and printing

- Every visitor (16+) types their email on iPad 1 and answers beta, waitlist and "more questions later".
- The plan is emailed automatically when it is ready (needs Gmail in `.env`, check with `npm run doctor`).
- **Auto-print**: staff page, button "Auto-print". On by default since 10 Dec. Make sure the A4 printer is the default printer (or set `PRINTER=` in `.env`), or switch it off here.
- **Export**: staff page, "Download sign-ups (CSV)". Do this at the end of every day, before you press the delete button.

## If an iPad shows an error or a white page

- The iPad now shows "Something went wrong on this screen" with a **Start again** button instead of a white page. The answers stay saved under the code.
- The exact error also appears in the laptop terminal as a line starting with `SCREEN ERROR`. Send that line to whoever fixes the code.
- After `git pull` and a restart, reload every iPad once. The page is no longer cached, so a reload always gets the newest version.

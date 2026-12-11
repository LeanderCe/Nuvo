# Decisions

Newest first. Add a line here whenever you change how something works and why.

## 7 Dec 2026 (late night, David's feedback)

- **Lead capture first** (moved 9 Dec, see below). New screen L1, at first right after age on iPad 1: email is required (the plan is sent there), plus three Yes/No questions that are never pre-set: beta tester, waitlist, more questions later. Under 16 are not asked. Visitors without consent are asked too and get the sample plan by email.
- **Saved at once.** The email and the three answers go into `contacts` as soon as they are typed, so a visitor who leaves early is still captured. Staff page: "Download sign-ups (CSV)". The daily wipe deletes emails of people who said No to all three (they only wanted the plan); opt-ins stay until the full wipe.
- **Incentive text** is `"incentive"` on L1 in `content/questions.json`. Empty for now: the team picks the offer (ideas: 1 free month at launch, early access for the first 100, a small reward at the booth, a raffle). Only write what the team will really give.
- **The end screen "Stay in touch" is gone.** Finish goes straight to "Enjoy your plan".
- **Plan is emailed automatically** when it is built. **Auto-print** is a switch on the staff page. Since 10 Dec it is on by default (David: on iPad 3 the plan goes straight to the printer); staff can switch it off, and test runs (`NUVO_TEST=1`) keep it off.
- **More visual questions.** Diet and foods to avoid are picture tiles (emoji now; add `"image"` to an option to show a photo or icon instead, for Joshua). Training days, session length, meals a day, cooking time and time outside are sliders (`"ui": "slider"`); the saved values are the same as before, so the rules did not change. Small motion: tiles and chips pop, questions slide in, a progress bar per area. All motion is off when the iPad has Reduce Motion on.

## 7 Dec 2026 (night, after the team feedback call)

- **Three iPads with a code.** iPad 1 creates a 3-digit code and shows it big (no printed card). iPad 2 and 3 only continue existing codes. iPad 3 builds one plan and holds the chat. Each finished iPad marks its part in `_done`. If a part is missing, the next iPad says so and offers to ask those questions there. Fallback agreed by the team: one iPad per visitor if the split does not work.
- **Questions.** Wearable step has "Skip for now". "How do you eat?" and "Anything you won't eat?" are one screen (18 foods; "No dairy" and "No gluten" moved into the foods list). Bedtime habit has 9 options. Stress check is written as full questions with 0 to 10 sliders.
- **Stress sliders are not the standard PSS-4.** The team wanted sliders for the iPad. The PSS-4 has 5 answer steps, so with sliders the score is no longer comparable to the standard. The plan does not use the stress check (tag `unused`), so nothing in the plan changes.
- **PDF uses less ink.** White tiles with a thin coloured edge instead of coloured fills.

## 7 Dec 2026 (late evening)

- **Plan by email is back.** "Email me my plan as a PDF" on the "Stay in touch" screen. Sent from the team Gmail (`GMAIL_USER`, app password) in the background. Not offered for sample plans (no consent, under 16). Failed emails show on the staff page with a Retry button. Email rows are deleted with the daily wipe, failed ones stay until sent or the full wipe.
- **No medicine talk, ever.** Questions about medicines, supplements or doses get a fixed reply ("ask your doctor or pharmacist") from code, without the AI. AI chat texts that name medicines, supplements, prescriptions or diagnoses are blocked.
- **WHOOP switch.** `JUNCTION_WHOOP=1` shows "Connect WHOOP" again, once our own WHOOP app is set up in Junction under Custom Credentials.

## 7 Dec 2026 (night, after the team call prep)

- **Feedback questions removed.** No "would you recommend Nuvo" score and no price question. The end screen is only "Stay in touch".
- **Skip only where the plan does not need the answer.** Each question is tagged `core`, `detail` or `unused`. Only `detail` and `unused` show "Skip". Unused today: B6 (N7 was removed on 9 Dec). Detail only: C3, F7, N3, N5, N8, B7, B8. Open `?review=1` to see the tags. The team decides whether to keep the unused ones.
- **The right coach answers.** A tapped coach or a named coach always answers. Otherwise topic words in English and German decide, and only then the AI. Reason: a vegetarian food question was answered by Max with a strength exercise.
- **Chat answers are personal.** The coaches get the visitor's goals, diet and barriers, so a weight-loss visitor gets a weight-loss answer.
- **Vegetarian and vegan knowledge added** (DGE 2024 position, Harvard plate, NHS iron).

## 7 Dec 2026 (evening, after Leander's first test)

- **Skip button** on every question except consent (C2), age (C4) and the PAR-Q safety check (C8). (Replaced later the same day by the `plan` tags, see above.) Skipping clears a half-given answer. The rules build a plan with any single answer missing (tested).
- **A skipped eating screen (SCOFF) means no calorie numbers.** Calories need all five SCOFF answers and a negative result.
- **Feedback and sign-up moved to the end.** After the plan, "Finish" opens "Before you go": recommend score 0 to 10, price question, waitlist, beta, research circle (score and price removed later the same day). Then a thank-you screen. The "email me my plan" box was removed because email sending is not built.
- **Wearable login on the visitor's own phone (9 Dec).** After picking a tracker the iPad shows a QR code. The visitor scans it, signs in on their phone (saved passwords work there) and the iPad fills in the numbers by itself. Second option: "Email me the link instead" sends the same link to the email from the sign-up screen. "Sign in on this iPad" keeps the old popup. Apple Watch stays on the Vital Connect code. The QR refreshes every 8 minutes because Junction link tokens expire. Tested against `scripts/fake-junction.ts`; still needs one real test with a real watch.
- **Wearable login note.** Under "Connect" the app says visitors sign in on the brand's own page and Nuvo never sees their password.
- **Plan:** the week 8 box says "Write your numbers on the lines with a pen." The empty lines are on purpose.

## 7 Dec 2026 (afternoon)

- **No WHOOP connect at the stand.** Junction has no default WHOOP app (needs our own WHOOP app and a Grow or Scale plan); the link page stayed white in Leander's test. WHOOP users type their numbers. Garmin, Oura, Fitbit and Polar keep the connect button.

- **New team logo** (wide sans wordmark with an orange, blue and green line) replaces the serif wordmark. Brand line: "A team in your corner, every day." The start screen is dark like the logo banner. Headings went back to Inter so they match the logo.
- **Order everywhere: Fitness, Nutrition, Wellbeing.** Stations, chat avatars, welcome messages and texts follow it. Station mode: 1 = check-in + Fitness, 2 = Nutrition, 3 = Wellbeing + sign-up. "Wellbeing" is written as one word.
- Open question for the team: the logo line runs orange, blue, green. In the spec, blue is Wellbeing and green is Nutrition, so with the new order the coach colours read orange, green, blue. Either swap the two coach colours or the two logo segments.

## 7 Dec 2026 (morning)

- **Look follows the team moodboard** (Miro): linen, espresso and sage. (The serif wordmark from this morning was replaced by the team logo in the afternoon.)
- **One coach answers per chat message.** The AI picks the coach by topic. Before, up to two coaches answered; that felt noisy.
- **Small emojis in the chat only.** At most one per message, cut by code. Never on the printed plan.
- **Offline answers.** If the AI fails, `offlineReply()` answers from the plan (coffee cut-off, stress tool, protein, first session, steps). Crisis and pain always get the fixed safe reply.
- **No tracker is the normal case.** Without a tracker, the bed and wake times from the questions become the sleep baseline on the plan.
- **Staff page with a PIN** (`/staff`). The delete route was open to anyone on the stand Wi-Fi before.
- **Reload keeps the visitor.** The pass number is kept in the browser tab until the visitor finishes or the screen resets.
- **Evening training advice corrected.** Evidence: evening training is fine for healthy people; only very hard sessions in the last hour before bed can hurt sleep (Stutz 2019, Frimpong 2021, Leota 2025). The old "no exercise 4 hours before bed" line was removed.
- **Apple Health** works without our own iOS app: the visitor installs Junction's free "Vital Connect" app and types a one-time code. The screen shows a QR code. Manual numbers stay as the faster option.

## 6 Dec 2026

- **AI is allowed for the demo** (Leander, overriding the "no AI" line in the team spec; legal questions come after Expo Day). Model: Claude API. Long term: an EU-hosted model with the same knowledge files.
- **Rules decide, AI writes.** All numbers and safety rules come from the rules engine that follows the spec. The AI writes sentences and chat replies only.
- **Wearables through Junction (EU sandbox).** Same as production, but at most 50 users per team. Base URL `https://api.sandbox.eu.junction.com`, header `x-vital-api-key`, key starts with `sk_eu_`. The link widget handles Garmin, Oura, Fitbit, Polar and others. Demo users with synthetic data are the fallback and count towards the 50.
- **Sandbox budget.** Use 2 or 3 fixed users for internal tests. Keep more than 40 places free for Friday.
- **Connect the device first, then the questions,** so data loads while the visitor answers. After about 90 seconds: manual numbers or demo data.
- **WHOOP** only works through Junction with our own WHOOP developer app (paid plans). Fallback: manual numbers or demo data.
- **Privacy.** Keys only in `.env` on the server; the browser only gets short-lived link tokens. Consent at the start, "not medical advice" note. Visitor data is deleted at the end of each day, Junction users too.
- **Repo.** Private GitHub repo `LeanderCe/Nuvo`, shared with the team later.

## 8 Dec 2026: goals page removed (David)

The check-in goals question (C7, "What do you want from the next 8 weeks?") was removed because each area asks about goals in more detail. The plan intro now lists the fitness goal (F1) and the food goal (N1). `weightGoal` already preferred N1, so calorie targets only change for visitors who picked "lose weight" in C7 but something else in N1.
- **Question order (8 Dec, David).** Inside each area, questions about what people do now come first and questions about what they want come last (goals at the end of each area), and two screens with the same format never follow each other. Only the order changed: every question, option and plan rule is the same, so the PDF is built from the same answers. The last question of an area no longer moves on by itself, so a quick double tap cannot skip the handover screen.

## Beta sign-up: cap of 50 (9 Dec 2026)
David set the beta cap to 50 people. The counter is real (rows with beta = 1, not example.com emails). The perks are only what the team can give now: a personal email from the founders, a call with the team, a vote on the next coach feature. No referrals at the Expo. Open point: when all 50 spots are taken, the card says so, "I'm in" is disabled, and visitors are pointed to the waitlist with first pick if a spot opens. The team can change this.

## Night timeline stays an extra, unscored screen (9 Dec 2026)
David wanted a game-like "draw your night" screen. The first three Sleep check (ISI) items ask for severity (none to very severe); minutes and taps on a timeline are a different answer, and turning them into an ISI score would mean inventing rules. So the timeline (B10) is an extra screen with plan "unused": it saves fallAsleepMin, wakeUps and earlyMin but changes no score and nothing on the printed plan. If the team wants it on the plan or in the scoring, that needs a new rule in src/rules/ first.
- **Cooking time question (N7) removed from the flow** (David, 9 Dec 2026). It was tagged `unused` and no rule read it (found by Yannik). The answer type stays in `src/types` so old sessions still load. The stress check (B6) is also unused but stays for now.
- **Coach names Marcus, Victoria, Daniel** (David, 9 Dec 2026), replacing Ben, Sofia, Elin. The wellbeing coach is now a man with a new photo. Earlier entries above keep the names used at the time.
- **Sign-up split from Yannik's notes is not built** (David, 9 Dec 2026). Email and opt-ins stay on L1 after the age question.
- **Email and opt-ins (L1) moved to the end** (David, 9 Dec 2026): L1 is now the last screen, right before the plan is built, because that is the peak of excitement. In 3-iPad mode it is on iPad 3. Trade-off: visitors who leave early are no longer captured.

## Fixes after the 9 Dec test run (David)
- **No page moves on by itself.** All auto-advance after a tap is removed; only Continue (or Enter in a text field) moves on. Continue ignores a second tap within 600 ms, so a double tap can't skip a page.
- **Sliders and dials follow the finger.** The roller uses a critically damped spring, keeps the grab offset and ignores a cancelled touch. Dials turn continuously while dragging and snap on release.
- **Intro.** After the start animation the app moves on after 750 ms instead of waiting for the full colour wash.
- **Code page.** The visitor's 3-digit code is now its own glass page right after the start screen (one device and iPad 1).
- **End-of-section pages.** After Fitness (iPad 1) and after the second section (iPad 2, now Wellbeing, see below) a page says "End of the … section", names the next iPad and shows the code again. David wrote "after the fitness section, after the well-being section"; we read that as "every section that ends with a move to the next iPad". The last section ends with the plan, so it gets no such page. Ask David if he meant something else.
- **Printed plan = v8 template.** `server/template.ts` now follows the team's v8 Inter template. Numbers still come only from PlanData; the cut levels still keep every persona on two pages.
- **Email me the link.** The email is asked at the end now, so the tracker screen has a small email field for the sign-in link. The address is saved as S1 and fills in the sign-up screen later; the opt-ins are still asked there.

## New section order: Fitness, Wellbeing, Nutrition (David, 9 Dec 2026, late)
David moved Nutrition to the end. Order everywhere is now Fitness, Wellbeing, Nutrition. Station mode: iPad 1 = check-in + Fitness, iPad 2 = Wellbeing, iPad 3 = Nutrition + sign-up + plan. The end-of-section pages are after Fitness (go to iPad 2) and after Wellbeing (go to iPad 3), which now matches David's own words. The printed plan already had sleep before food on the back. This replaces the "Order everywhere: Fitness, Nutrition, Wellbeing" decision of 7 Dec.

## Second round after the test run (David, 10 Dec 2026)

- Intro: stays fast, but the next page now loads under the colour wash and the colour dissolves over it (0.75 s) instead of a hard cut.
- Recentred: age dial sits centre-left, and single-control pages (age, height and weight, sliders, pills, night timeline) sit in the middle of the page.
- "Where will you train?": photo cards in two rows (3 + 2) so the pictures are visible.
- Night timeline (B10): only two moves, drag the moon to when you fall asleep and the sun to when you wake up. The wake-up taps are gone. Still unscored, plan "unused".
- Sleep check (ISI): now looks like the Stress check, on a dark page with one line symbol per question and numbered answers 0 to 4 with their labels instead of half moons. Items and scale are unchanged.
- Auto-print is on by default (see above). The 3-iPad hand-over is unchanged: iPad 1 and iPad 2 end on a page with the code and "Next visitor", so the visitor cannot go on there; iPad 2 and iPad 3 start by typing the code.

## Fixes from the design review (David asked for all of them, 10 Dec 2026)
Review page: https://claude.ai/artifact/JJwhSH6mg4egavBF5mfbAz
- **Code box on iPad 2 and 3**: the digits were cream on a white box and could not be seen. Now espresso on white.
- **Result screen**: the chat scrolled the whole page to its newest message, so on a portrait iPad "Printing now" and the Print buttons were off screen. Only the chat list scrolls now, and the page opens at the top.
- **Beta teaser**: the live beta count ("12 of 50 beta spots taken. Claim yours at the end on iPad 3.") shows on the iPad 1 to 3 start screens and on both end-of-section pages, so people who leave early still hear about it. Hidden when the beta is full or the count can't load.
- **Beta vs launch list**: the waitlist row is now "Tell me when Nuvo launches / One email on launch day. Nothing else." After a beta yes it folds into a note ("As a beta tester you hear about the launch first."). Section heading "Stay with your coaches" instead of "Get in early".
- **Question titles at the top again**: this undoes the 10 Dec "recentred" change for single-control pages. With centred and top titles mixed, and light and dark pages alternating, the eye had to look for the question on every screen. Easy to undo in `App.tsx` (the `qwrap mid` class) if David prefers the centred look.
- **Header shows all three parts** (Fitness, Wellbeing, Nutrition) on every iPad, so the percentage restarting per iPad reads as "part 2 of 3".
- **"Next visitor" is a small staff button** in the bottom corner, labelled "Staff: next visitor", away from the visitor's code.
- **What the coach knows**: the end-of-section pages repeat two of the visitor's own answers ("Marcus now plans around 3 days a week, about 45 minutes each."). These are the visitor's answers, not plan numbers.
- **"No to all"** on the SCOFF food check too, like the PAR-Q.
- **Dials**: the age hint says "25? Tap the number. Or swipe to your age." Height and weight say "tap to pick". Continue still needs a tap, so we don't save a default nobody chose.
- **Offline crisis check**: also catches "hopeless", "give up on everything", "can't go on", "no way out" and similar (tests added). This errs on the safe side: a false alarm shows the help numbers, a miss shows nothing.
- **Old copy**: "Please take a new card" is now "This code is finished. Start a new plan at iPad 1 with Marcus."
- **Email**: confirms the launch list (S3) and coach questions (S5) with one line each; when the beta is full it says so and what happens next. "Save my spot" says the team confirms the spot after the reply.
- Not built: shortening the flow (needs real timings from Friday's staff page first) and larger cards to fill portrait screens (a look decision for David).

## Night timeline removed (David, 10 Dec 2026 afternoon)
Test visitors found the Wellbeing part confusing and the whole flow too long (about 9 minutes, target 4 to 5). David asked to remove the "draw your night" screen with the moon and sun (B10) entirely. It was never scored (plan "unused"), so the plan does not change. The component `src/ui/NightTimeline.tsx` stays in the code, unused, in case it comes back after the Expo.

## Wearable screen removed, new answer options (David, 10 Dec 2026 afternoon)
- **Wearable screen (C9) removed** from the flow: too slow and confusing at the stand. The plan already works without a tracker (it uses the visitor's own numbers). `src/ui/Wearable.tsx` and `server/junction.ts` stay in the code, unused, so it can come back later. Start screen and consent no longer mention tracker data.
- **"How do you eat?" (N4)** gets "Lactose-free" and "Gluten-free". They use the existing `nodairy` and `nogluten` rules (dairy or gluten foods are left out of the plate and greyed out on the food tiles). Lactose-free is treated as no dairy, which is stricter than needed (lactose-free milk is fine); N4 is still one choice, so a vegetarian who is also lactose-free picks one.
- **"What sports do you enjoy?" (F7)** gets "Dance" (a cardio option in the plan) and "Other", which opens a text box "Which sport?". The free text goes to the coaches only (as `otherSport`), never into plan numbers.
## Small fixes from David's PDF comments (10 Dec 2026)

- "No to all" sits at the top of both yes/no screening pages (PAR-Q, SCOFF), above the questions.
- Pain question (F8) gets "Other". Picking it opens a field to type where it hurts (`F8paintext`). The text only goes to the coaches as context; no rule reads it and it swaps no exercise.
- Sleep times (B2) reworded: "When do you usually sleep?", wheels "Bedtime on work days", "Wake-up on work days", "Wake-up on free days", with a line that free days are weekends and days off.
- Removed to shorten the flow: "What do you usually do in the last hour before bed?" (B5) and "How much time do you spend in parks, woods or by water?" (B8). Without B5 the screen habit is no longer added (the other sleep habits fill the list). Without B8 every plan gets the "build up to 2 hours a week in green space" nudge.
- Sleep and Stress check cards no longer end on an "All answered" box. After the last answer the last card stays and Continue is ready. The cylinder still lets the visitor jump back.
- Wellbeing check (WHO-5) keeps its 5 statements, because the score decides the support note. The picture rows are replaced by plain sliders (rollers) without symbols.
- SCOFF keeps all 5 questions (David chose this on 10 Dec).
- "Dance" removed from F7 again (David, 11 Dec); "Other" with its text box stays. The dance cardio rule stays in src/rules/fitness.ts, unused.
- Pain chips (F8) have no "None" any more (David, 11 Dec). A visitor with no pain just taps Continue; no chip picked means no pain.
- Stress check (B6, PSS-4) removed (David, 11 Dec). No rule used its score, so the plan does not change. `pss4Score` stays in src/safety for later.
- More pages removed (David, 11 Dec): "How many days a week do you usually exercise?" (F2; the calorie estimate now uses only the planned training days, F4), "What usually helps you unwind?" (B7) and the barrier cards on F8. F8 now asks only "Any pain or injury that limits you?". Without barriers the session rules use their defaults.
- Instead of B7, every plan gets "Or try one of these" under the stress tool: a walk outside, guided rest, write it down (fixed rule texts in src/rules/wellbeing.ts). We assume most visitors have no unwind routine yet.
- "How do you usually feel during the day?" (N5) stays. Its answers now lead the nutrition "because" line, and each answer has a matching tip.
- Wellbeing check (B9, WHO-5) removed (David, 11 Dec) to shorten the flow. The low-wellbeing note on the plan no longer appears; the crisis reply in the chat is unchanged. `who5Score` stays in src/safety.
- Quick safety check (C8) reworded into short plain questions (David, 11 Dec). Still the same 7 PAR-Q+ topics and the same rule: any "yes" adds the "check with your doctor first" line. The wording is no longer the official PAR-Q+ text, so the help line says "based on".
- Sleep check (B3) has a new look (David, 11 Dec): one statement at a time on a full-page gradient that starts in the brown of the other dark pages and turns deep blue (brown stays at the edges) that gets darker with every answer, answers as big stacked words, a "1 of 7" tally, and a brighter Continue when all 7 are answered. ISI items and scoring unchanged.

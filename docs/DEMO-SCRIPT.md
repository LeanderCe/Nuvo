# Demo script for the team call (about 15 minutes)

Before the call: `npm start`, open `http://localhost:8787` in one tab and the deck in another. Close the plan PDFs from earlier runs.

## 1. Slides 1 to 2 (2 min)
What Nuvo is at the stand: 12 minutes of questions, a printed plan, a coach chat.

## 2. Live run (6 min)
Let a teammate answer. Tips:
- Give a real first name, it shows up on the plan and in the chat.
- Tracker question: pick **None**. That is what most visitors will do. Say: the plan uses bed and wake times instead.
- Optional: pick Garmin and type three numbers to show the watch box on the plan.
- Waiting screen: the plan is built in under a second, the personal texts take about 10 seconds.

## 3. The result (4 min)
- Scroll the plan preview. Point at "Check these three again in week 8" and the training week.
- Chat, ask these in order:
  1. "Is a coffee at 6pm ok?" → Eleanor answers with their own cut-off time.
  2. "I only have 15 minutes today" → Marcus.
  3. "Write me a python script" → politely refused.
- Press **PDF** to show the print version (or **Print my plan** if a printer is connected).

## 4. Slides 3 to 6 (3 min)
How the AI works (rules decide, AI only writes), what is tested, what is left before Friday.

## If something goes wrong
- Chat or texts slow: the internet is the problem. Everything still works with rule texts.
- Page stuck: reload. Answers are saved on the server, the visitor's pass number brings them back.
- Staff page: `http://localhost:8787/staff` (PIN in `.env`, default 2580). Shows all plans, lets you print again.

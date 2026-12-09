# Contributing

## Setup

```bash
git clone https://github.com/LeanderCe/Nuvo.git && cd Nuvo
npm install
cp .env.example .env     # ask Leander for the keys, never commit them
npm run dev              # hot reload: app on http://localhost:5173, API on 8787
```

## Workflow

1. Pull `main`, create a branch: `git checkout -b your-name/short-topic`.
2. Make a small change. If you use Claude, ChatGPT or Cursor, point it at `AGENTS.md` first.
3. Run `npm run check` (typecheck and tests). For screen or plan changes also run the e2e script or `npm run pdf:personas` (see `AGENTS.md`).
4. Update the matching doc in `docs/` if behaviour changed, and add a line to `docs/DECISIONS.md` for real decisions.
5. Commit in English, present tense ("Add stretching tip to Eleanor's knowledge"), push, open a pull request into `main`.
6. GitHub runs the same check. Merge when it is green and someone looked at it.

## Who usually owns what

| Area | Folder |
|---|---|
| Questions and plan texts | `content/`, `knowledge/` |
| Plan rules and safety | `src/rules/`, `src/safety/` |
| Screens and look | `src/ui/`, `src/App.tsx`, `src/styles.css` |
| Server, AI, wearables, PDF | `server/` |

## Do not

- commit `.env` or any key
- let the AI decide numbers (see `AGENTS.md`, rule 1)
- add health facts without a source
- push straight to `main` once the team works in parallel

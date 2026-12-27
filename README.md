# Moticon

A focus timer with a face. Pick one thing, start driving, and the sun sets as your minutes pass.

- **It reacts.** The sun concentrates while you work, checks if you're still there, dozes off if you leave, and celebrates when you finish.
- **It listens.** At the end you write what you got done. Clear notes are worth more points.
- **It keeps score kindly.** Missing a check pauses the timer. It never takes points away.
- **It's private.** No account. Everything stays in your browser, and you can save a backup file.

## Run it

```sh
npm install
npm run dev     # http://localhost:3000
```

Set `GEMINI_API_KEY` in `.env` to have Gemini read notes and suggest ideas. Without it, simple rules on the device do both.

`npm run build` then `npm start` runs the production version. It also deploys to Vercel as it is: the app is static and `api/` holds two functions.

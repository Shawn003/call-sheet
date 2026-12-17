# Call Sheet

A tiny call sheet app for a film shoot day. Enter the date, location and general call, add scenes and cast, and get a clean, time-ordered call sheet that anyone can open on their phone.

## Features

- **Shoot day**: date, location, general call time
- **Scenes**: scene number, short description, time
- **Cast**: name, character, call time
- **Call sheet view**: cast calls and scenes sorted by time, mobile-first
- **Saves in the browser** (localStorage), no sign-in
- **Share link**: the whole sheet is encoded in the URL (`#s=...`), so anyone can open it read-only, with no server or account
- **Print**: prints just the sheet
- **Paste a scene list**: paste plain text, one scene per line, and it fills in the scenes
- **Automated tests** for the core logic

## Run locally

No build step and no dependencies. ES modules need a local server, so the file can't just be double-clicked:

```bash
npm start            # or: python3 -m http.server 8000
```

## Tests

```bash
npm test             # uses Node's built-in test runner (Node 18+)
```

## Project structure

```
index.html          page layout (edit view + sheet view)
style.css           styles, mobile layout, print styles
src/sheet.js        pure logic: sorting, time formatting, share-link encoding, scene-list parser
src/app.js          DOM: rendering, events, saving to localStorage
tests/sheet.test.js unit tests for src/sheet.js
```

Logic and UI are kept separate so the logic can be tested without a browser.

## Deploy (GitHub Pages)

1. Push this repo to GitHub (public).
2. Go to **Settings → Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After about a minute the app is live at `https://<username>.github.io/<repo-name>/`.

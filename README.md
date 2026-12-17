# Call Sheet

A tiny call sheet app for a film shoot day.

**Live demo:** https://shawn003.github.io/call-sheet/call-sheet/

## Screenshots

| Call sheet | Edit | Shared link |
|---|---|---|
| ![Call sheet view](call-sheet/screenshots/sheet.png) | ![Edit view](call-sheet/screenshots/edit.png) | ![Sheet opened from a shared link](call-sheet/screenshots/shared-link.png) |

## Features

- **Shoot day:** date, location, general call time
- **Scenes:** number, description, time
- **Cast:** name, character, call time
- **Call sheet:** sorted by time, mobile-friendly
- **Saves in the browser:** localStorage, no sign-in
- **Share link:** the whole sheet is encoded in the URL and opens read-only
- **Print**
- **Paste a scene list:** plain text, read by a rule-based text parser (not AI)
- **Automated tests**

## Tech stack

Plain HTML, CSS and JavaScript (ES modules). No framework, no build step, no dependencies. Tests use Node's built-in test runner. Hosted on GitHub Pages.

## Run locally

```bash
cd call-sheet && python3 -m http.server 8090
```

Then open http://localhost:8090

## Tests

```bash
cd call-sheet && node --test
```

## Project structure

```
call-sheet/index.html            page layout
call-sheet/style.css             styles, including mobile and print
call-sheet/src/sheet.js          pure logic
call-sheet/src/app.js            UI and events
call-sheet/tests/sheet.test.js   tests for the logic
```

Logic and UI are separate so the logic can be tested without a browser.

## How I used AI

TODO: fill in

## What I cut / what's next

TODO: fill in

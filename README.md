# Starframe

Starframe is a local-first catalog for browsing GitHub stars and organizing them into collections. The initial screen is an example library. Import a GitHub username to browse that account's public stars.

## Run

Use `npm ci` and `npm run dev` for development. Use `npm run build` to produce the static app in `dist/`.

## Data

The GitHub REST API supplies repository metadata. Collections and imported libraries are stored per account in this browser. Importing the same account refreshes its repository list and keeps its collections. No GitHub credentials are required.

Implementation chat: 01a233ab-24ef-7253-8b36-994677a2d1fa

## Local preview

Open [Starframe](http://127.0.0.1:4173/) while the preview is running. Restart the production preview with `npm run preview -- --port 4173 --strictPort` after building. Use the same address to reopen collections saved in this browser.

Use **Import from GitHub** to load a username. Select a repository and choose **Collection** to organize it. **Open on GitHub** opens the original project. See [verification results](RESULT.md) for the tested workflows.

# Starframe verification

The production build was served at http://127.0.0.1:4173/ and opened in the Codex in-app browser. The first launch shows a seven-repository example library with local artwork. Import from GitHub replaces the active view with a public account’s stars.

## Browser checks

- A live import returned three public starred repositories for octocat. Reloading reopened that account.
- Searching for Tailwind CSS opened a preview with the correct GitHub destination.
- A new collection retained its assigned repository after a reload. Renaming and deleting the test collection both succeeded.
- Language filtering, clearing an empty search, and moving between featured repositories worked.
- Desktop at 1536 × 1024 and mobile at 390 × 844 displayed the artwork. A fresh mobile launch had no page-level horizontal overflow. The repository shelf scrolls horizontally on small screens.
- The browser workflow produced no uncaught page errors.

## Visual review

Compared the desktop screenshot with the generated concept at the same viewport size. Adjusted the hero height and shelf gutters, corrected the navigation underline, and restored the branded React poster for its current GitHub owner. Checked the top navigation, feature hierarchy, artwork crop, five-cover shelf, and collection row. The collection counts and library indicator identify saved contents and sample data. Repository owners and star counts use GitHub metadata.

## Repeatable checks

Run `npm test` for pagination, error handling, refresh membership, and username validation. Run `npm run build` for the production bundle.

## Signed-in GitHub import

The live local app recognized the active GitHub CLI account and imported all six pages of stars. The final total matched GitHub's authenticated count of 589. Only the application code, artwork, and example library are versioned. The user's library stays in browser storage.

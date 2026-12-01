# Starframe

Browse GitHub stars as a cinematic library. Search by name, language, or topic, open repository previews, and organize repositories into personal collections.

## Connect GitHub

Open **Connect GitHub**. If the displayed account is yours, select **Import my stars**. To connect a different account, select **Sign in with another account**, enter the displayed code on GitHub, and return to Starframe. If this is your first connection, select **Sign in with GitHub**.

The local app uses GitHub CLI for browser sign-in and reads the signed-in account’s starred repositories through GitHub’s GraphQL API. The import includes private repositories accessible to that account. GitHub CLI manages credentials on the computer. Authorizing another account changes the active GitHub CLI account.

Refresh through **Connect GitHub → Import my stars**. A successful refresh preserves collections for repositories that are still starred. The previous library stays available if an import is interrupted.

Choose **Import a public username instead** to browse a public library without signing in. The example library is available from the profile menu.

## Run locally

Install Node.js 22.12 or newer and [GitHub CLI](https://cli.github.com/). From this directory:

```sh
npm ci
npm run build
npm run preview -- --port 4173 --strictPort
```

Open [Starframe](http://127.0.0.1:4173/). Use the same browser and address to reopen saved collections. For development, run `npm run dev`. Run `npm test` to check the import and local connection handling.

## Data and hosting

Repositories and collections are stored in this browser, including metadata for any private stars you import. Clearing site data removes saved libraries. Public and authenticated imports have separate storage keys.

GitHub sign-in runs on the local Starframe server in both development and preview. Serve the app directly on the loopback address for personal use. A static deployment of `dist/` supports the example library and public username imports only.

[GitHub CLI sign-in documentation](https://cli.github.com/manual/gh_auth_login) · [Verification results](RESULT.md)

Implementation chat: 01a233ab-24ef-7253-8b36-994677a2d1fa

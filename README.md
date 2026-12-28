# Trello Request Queue

[Open the live queue](https://matt-request-queue-6b24.neuronsarealsocool.chatgpt.site)

A public request form and read-only view of a Trello board. The form appears above the board. Submissions create cards at the top of the request queue. The site hides Build and Designer Site Studio. Both lists remain visible on the public board. During outages only unsynced requests appear. The board refreshes every 30 seconds. If Trello is unavailable, requests stay in D1 and appear as site requests. They are not automatically retried.

## Local development

Use Node.js 22.13 or newer and npm. Run the migration once per fresh local database.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_chief_starhawk.sql
npm start
```

Local previews without credentials read the public board and save submissions locally. Use a separate test board for write tests.

## Configure your own board

In `app/api/queue/route.ts`, replace the board ID and both occurrences of the default list ID. Use a public board. Configure `TRELLO_KEY` and `TRELLO_TOKEN` as server secrets with a dedicated board member account. Keep credentials out of Git and browser code. Grant only the access needed to create cards.

Deploy to a Worker-compatible host with a D1 binding named `DB` and apply the SQL migration in `drizzle/`. For Sites, register your own project before deploying. GitHub Pages alone cannot run the API or store server secrets.

## Privacy

Submitted titles are public. The server rejects blank titles, limits requests to 160 characters and throttles duplicates. Review abuse protections before advertising a public deployment.

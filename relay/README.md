# Battle of Gotthard relay

A tiny Cloudflare Worker that lets phones play online. The host phone still runs the game; the relay only passes messages between the phones in a room (one Durable Object per room, nothing is stored).

## Deploy from the Cloudflare dashboard (works on a phone)

Workers & Pages → Create application → Import a repository → pick this repo, then:

- Project name: `battle-of-gotthard` (must match `name` in `wrangler.jsonc`)
- Root directory: `relay`
- Build command: empty
- Deploy command: `npx wrangler deploy`
- Non-production branch deploy command: `npx wrangler preview`

## Deploy from a computer

```
cd relay
npx wrangler login
npx wrangler deploy
```

Either way you get an address like `https://battle-of-gotthard.YOURNAME.workers.dev`.
Put that address in `js/config.js` in the main game (`RELAY_URL`), or tell Claude and it will do it.

If you host the game somewhere other than GitHub Pages, add that site to `ALLOWED_ORIGINS` in `wrangler.jsonc` and deploy again.

## Cost

It fits the Workers Free plan for friends-and-family use. If a free limit is ever reached, new games fail until the daily reset (00:00 UTC); there is no surprise bill.

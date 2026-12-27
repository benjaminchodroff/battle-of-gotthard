# Battle of Gotthard relay

A tiny Cloudflare Worker that lets phones play online. The host phone still runs the game; the relay only passes messages between the phones in a room (one Durable Object per room, nothing is stored).

## Deploy (once)

You need Node.js and a free Cloudflare account.

```
cd relay
npx wrangler login
npx wrangler deploy
```

Wrangler prints the address, for example `https://battle-of-gotthard.YOURNAME.workers.dev`.
Put that address in `js/config.js` in the main game (`RELAY_URL`), or tell Claude and it will do it.

The game is played at https://battle.benchodroff.com, which this same Worker serves (a custom domain in `wrangler.jsonc`, fetching the GitHub Pages build). If you host the game at another address, add it to `ALLOWED_ORIGINS` in `wrangler.jsonc` and deploy again.

## Cost

It fits the Workers Free plan for friends-and-family use. If a free limit is ever reached, new games fail until the daily reset (00:00 UTC); there is no surprise bill.

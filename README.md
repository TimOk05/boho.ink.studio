# Boho Ink Studio

A static, independent website concept for Katy McCabe’s studio in Lincoln. The enquiry notepad runs in the browser. The live enquiry link goes to Get Ink.

Run `npm ci` and `npm run dev`, then open `http://127.0.0.1:4193/boho.ink.studio/`. For browser tests, install Chromium with `npx playwright install chromium` if needed, and run `npm test`. Run `npm run check` for syntax and `npm run copycheck` for the en-GB spelling audit.

GitHub Pages publishes the static files in `main:/docs`. The concept carries a `noindex` directive. See [asset notes](ASSETS.md) and the [handoff](DEMO-HANDOFF.md).

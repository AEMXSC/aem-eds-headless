# React + Vite example

A browser-only React app made editable in SC Studio with the same `sc.ts` helper as the Next.js
tutorial. It imports `src/lib/sc.ts` from the repo root instead of keeping a copy.

```bash
cd examples/react-vite
npm install
npm run dev
```

Open `http://localhost:5173/`, then in SC Studio
(`https://da.live/app/aemxsc/sc-studio/studio`) type `localhost:5173` in the address bar.

It reads `aemxsc/wknd-adventures` by default. To read your own site, create `.env.local`:

```text
VITE_SC_ORG=<org>
VITE_SC_SITE=<site>
VITE_SC_ROOT=/wknd-next
```

What it shows, and its limits (AI crawlers see an empty page): [docs/react-spa.md](../../docs/react-spa.md).

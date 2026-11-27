# Set it up with a coding agent

Everything in this tutorial can be done by a coding agent (Claude Code, GitHub Copilot, Cursor…):
seed your DA site, add the config rows, run the app and the checks, and deploy. The repo is
built for it: [`AGENTS.md`](../AGENTS.md) gives the agent the steps and the checks, and every
script that writes to DA shows its plan first.

What the agent can't do on its own is **sign in**. Give it access up front, or it will stop
half way.

## 1. Give it access

| Access | Needed for | How you give it | Keep it safe |
|---|---|---|---|
| **DA** (Adobe IMS) | saving records (`seed`) and config rows (`setup:site`) | run `npx github:adobe-rnd/da-auth-helper token` yourself; it signs you in in the browser and caches a token in `~/.aem/da-token.json`, which the scripts read | your own DA rights apply; use a sandbox site; the agent runs the scripts, it doesn't need to read the token |
| **DA connector** (optional) | letting the agent read and edit DA content directly | if your agent has a DA connector (MCP), sign it in before you start | the connector uses your account |
| **DA config rights** | `setup:site --apply` | be an admin of the DA org and site, or have one run that step | the script changes only its own rows |
| **GitHub** | creating your repo and pushing | `gh auth login` | |
| **Vercel** (or your host) | deploying, setting environment variables | `vercel login`, or a `VERCEL_TOKEN` scoped to one team | |

AEM Assets needs no setup for the agent: authors pick images in SC Studio.

## 2. Allow the commands (Claude Code)

Agents rightly refuse to read credential files on their own. Instead of granting that, allow the
repo's scripts, which read the token themselves. In `.claude/settings.local.json` (not
committed):

```json
{
  "permissions": {
    "allow": [
      "Bash(npm install)",
      "Bash(npm test)",
      "Bash(npm run schemas:*)",
      "Bash(npm run seed:*)",
      "Bash(npm run setup:site:*)",
      "Bash(npm run check:editable:*)",
      "Bash(npm run check:crawlable:*)",
      "Bash(npm run dev)",
      "Bash(npm run build)"
    ],
    "deny": ["Read(~/.aem/**)"]
  }
}
```

Other agents have the same idea under another name (an allowlist of terminal commands); allow
the same `npm run` scripts.

## 3. Point it at the repo

**A new site from this tutorial:**

> Clone https://github.com/AEMXSC/aem-eds-headless and set it up for my DA site `<org>/<site>`,
> following the "Set up a DA site" task in AGENTS.md. Run every write as a dry run first and
> show me the plan before anything is saved. Stop and tell me if a step needs access you don't
> have.

**An existing Next.js app:**

> Make the Next.js app in this folder editable in SC Studio, using
> https://github.com/AEMXSC/aem-eds-headless as the reference. Follow the "Make an existing
> Next.js app editable" task in its AGENTS.md. The content is on DA site `<org>/<site>`, schemas
> in `/.da/forms/schemas/`. Finish when `check:editable` and `check:crawlable` pass.

## 4. What it will do, and what it asks you

| Step | Command | Writes to |
|---|---|---|
| Install, generate types | `npm install`, `npm run schemas` | the repo |
| **You sign in to DA** | `npx github:adobe-rnd/da-auth-helper token` | your machine |
| Seed the model and records | `npm run seed -- --dry-run`, then `npm run seed -- --build-index` (first time only) | your DA site |
| Add `editor.path` | `npm run setup:site`, then `-- --apply` | your DA org config |
| Run and check | `npm run dev`, `check:editable`, `check:crawlable` | nothing |
| Deploy | `vercel`, set `SC_ORG`, `SC_SITE`, `SC_ROOT`, `SITE_URL` | your host |
| List the app for SC Studio | `npm run setup:site -- --app-url=https://… --apply` | your DA site config |
| Check the deployment | `APP_URL=https://… npm run check:editable` and `check:crawlable` | nothing |

## Ground rules to give your agent

- **A sandbox first.** Point it at a DA site made for practice, not your production site.
- **Plans before writes.** `seed` has `--dry-run`; `setup:site` writes only with `--apply`.
- **Tokens stay out.** Never in the repo, logs, chat or a commit. `.env*` files are ignored by git.
- **Never POST to `query.json`.** That rebuilds the site's index; only `seed --build-index` does it, once.

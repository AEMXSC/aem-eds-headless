#!/usr/bin/env node
/**
 * Adds the two config rows this app needs to your DA org and site, leaving everything else as is:
 *   - org config, sheet data:  editor.path  /<org>/<site><SC_ROOT>=<editor>   (chapter 2)
 *     only when the folder has none: an editor someone already chose is kept unless --editor is given
 *   - site config, channels:   your deployed app's address, so SC Studio can edit it (chapter 5)
 *     in the "previews" sheet instead when the site has one and no "channels" sheet, because
 *     SC Studio reads "channels" first and a new one would hide every previews row
 *
 * Dry run by default: it shows the changes. Add --apply to save them.
 *
 *   SC_ORG=<org> SC_SITE=<site> npm run setup:site
 *   SC_ORG=<org> SC_SITE=<site> npm run setup:site -- --app-url=https://my-app.vercel.app --apply
 *
 * Options: --editor=form (DA's form editor, default) or --editor=studio (SC Studio)
 *          --app-url=<https url>  add a channels row for that app
 *          --title=<name>         the row's title (default "WKND app")
 * Auth: DA_TOKEN, or ~/.aem/da-token.json from `npx github:adobe-rnd/da-auth-helper token`.
 * Writing needs the right to edit your DA org and site config.
 */
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  appRow, channelKey, channelSheet, editorPathKey, editorPathRow, existingEditorPath, upsertRows,
} from './lib/da-config.mjs';

const DA_ADMIN = 'https://admin.da.live';
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const APPLY = process.argv.includes('--apply');

async function loadToken() {
  if (process.env.DA_TOKEN) return process.env.DA_TOKEN;
  try {
    const cached = JSON.parse(await readFile(join(homedir(), '.aem/da-token.json'), 'utf8'));
    const token = cached.access_token || cached.token;
    if (token) return token;
  } catch { /* no cached token: say how to get one below */ }
  throw new Error('No IMS token. Set DA_TOKEN or run: npx github:adobe-rnd/da-auth-helper token');
}

async function readConfig(path, auth) {
  const res = await fetch(`${DA_ADMIN}/config${path}`, { headers: auth });
  if (res.status === 404) return null;
  if (res.status === 401) throw new Error('401: the token expired. Run: npx github:adobe-rnd/da-auth-helper token');
  if (!res.ok) throw new Error(`Reading the config at ${path} failed (HTTP ${res.status}).`);
  return res.json();
}

async function saveConfig(path, auth, config) {
  const body = new FormData();
  body.append('config', JSON.stringify(config));
  const res = await fetch(`${DA_ADMIN}/config${path}`, { method: 'POST', headers: auth, body });
  if (res.status === 401 || res.status === 403) throw new Error(`You can't edit the config at ${path}. Ask an admin of that org or site.`);
  if (!res.ok) throw new Error(`Saving the config at ${path} failed (HTTP ${res.status}). Nothing else was changed.`);
}

async function main() {
  const org = process.env.SC_ORG;
  const site = process.env.SC_SITE;
  const root = (process.env.SC_ROOT || '/wknd-next').replace(/\/+$/, '');
  if (!org || !site) throw new Error('Set SC_ORG and SC_SITE to your own DA org and site.');
  const auth = { Authorization: `Bearer ${await loadToken()}` };

  const plans = [];
  const orgConfig = await readConfig(`/${org}/`, auth);
  const current = existingEditorPath(orgConfig, { org, site, root });
  if (current && !arg('editor')) {
    // someone already chose an editor for this folder (SC Studio, say): keep it
    console.log(`ok   /${org}/: editor.path already set (${String(current.value).split('=').slice(1).join('=')}); pass --editor to change it`);
  } else {
    plans.push({ path: `/${org}/`, ...upsertRows(orgConfig, 'data', [editorPathRow({ org, site, root }, arg('editor') || 'form')], editorPathKey) });
  }
  const appUrl = arg('app-url');
  if (appUrl) {
    const siteConfig = await readConfig(`/${org}/${site}/`, auth);
    const sheet = channelSheet(siteConfig);
    const row = appRow(sheet, appUrl, arg('title'));
    // any row for this app's address already lets SC Studio edit it: add, never rewrite rows
    if ((siteConfig?.[sheet]?.data ?? []).some((r) => channelKey(r) === channelKey(row))) {
      console.log(`ok   /${org}/${site}/: ${sheet} already lists ${row.url}`);
    } else {
      plans.push({ path: `/${org}/${site}/`, ...upsertRows(siteConfig, sheet, [row], channelKey) });
    }
  }

  for (const { path, config, changes } of plans) {
    if (!changes.length) {
      console.log(`ok   ${path}: already set up`);
      continue;
    }
    changes.forEach((c) => console.log(`${APPLY ? 'save' : 'plan'} ${path} ${c.sheet}: ${c.action} ${JSON.stringify(c.row)}`));
    if (APPLY) await saveConfig(path, auth, config);
  }
  if (!APPLY && plans.some((p) => p.changes.length)) console.log('\nDry run: nothing was saved. Run again with --apply to save.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

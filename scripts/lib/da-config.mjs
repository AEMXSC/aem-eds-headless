/*
 * Merging rows into a DA config (org or site) without touching anything else. Pure functions,
 * so the setup script's changes are tested (tests/da-config.test.mjs) and can be shown before
 * anything is written.
 */

export const EDITORS = {
  form: 'https://da.live/app/aemsites/sc-editor/form#',
  studio: 'https://da.live/app/aemxsc/sc-studio/studio#',
};

const sheet = (rows) => ({
  total: rows.length, limit: rows.length, offset: 0, data: rows,
});

/** Any DA config JSON (multi-sheet, single sheet or empty) as a multi-sheet config. */
export function asMultiSheet(raw) {
  if (raw && Array.isArray(raw[':names'])) return structuredClone(raw);
  const out = { ':names': [], ':version': 3, ':type': 'multi-sheet' };
  if (raw && Array.isArray(raw.data)) {
    out.data = sheet(raw.data);
    out[':names'].push('data');
  }
  return out;
}

/**
 * Adds or updates rows in one sheet, matched by keyOf(row). Every other sheet and row is kept.
 * → { config, changes: [{ sheet, action: 'add' | 'update', row }] }
 */
export function upsertRows(raw, name, rows, keyOf) {
  const config = asMultiSheet(raw);
  const current = config[name]?.data ?? [];
  const next = [...current];
  const changes = [];
  rows.forEach((row) => {
    const at = next.findIndex((r) => keyOf(r) === keyOf(row));
    if (at < 0) {
      next.push(row);
      changes.push({ sheet: name, action: 'add', row });
    } else if (Object.entries(row).some(([k, v]) => String(next[at][k] ?? '') !== String(v))) {
      next[at] = { ...next[at], ...row };
      changes.push({ sheet: name, action: 'update', row: next[at] });
    }
  });
  config[name] = { ...config[name], ...sheet(next) };
  if (!config[':names'].includes(name)) config[':names'].push(name);
  return { config, changes };
}

/** The org config row that opens this app's records in an editor. One row per folder. */
export function editorPathRow({ org, site, root }, editor = 'form') {
  const url = EDITORS[editor];
  if (!url) throw new Error(`Unknown editor "${editor}": use ${Object.keys(EDITORS).join(' or ')}.`);
  return { key: 'editor.path', value: `/${org}/${site}${root}=${url}` };
}

/** editor.path rows are matched by their folder, so other folders' rows are left alone */
export const editorPathKey = (row) => (row.key === 'editor.path' ? `editor.path ${String(row.value).split('=')[0]}` : `${row.key} ${row.value}`);

/** The site config channels row that lets SC Studio edit the app at this address. */
export function channelRow(appUrl, title = 'WKND app') {
  const url = new URL(appUrl);
  if (url.protocol !== 'https:') throw new Error('Channels list deployed apps on https. localhost needs no row.');
  return { title, url: `${url.origin}/` };
}

/**
 * Which sheet SC Studio reads the app list from: "channels", else "previews" (the same rule as
 * SC Studio). Adding a "channels" sheet to a site that uses "previews" would hide every previews
 * row, so an existing "previews" sheet is extended instead.
 */
export function channelSheet(raw) {
  if (raw?.channels) return 'channels';
  if (raw?.previews) return 'previews';
  return 'channels';
}

/** The row for that sheet: channels rows have a title; previews rows a label and a device. */
export function appRow(sheetName, appUrl, title) {
  const row = channelRow(appUrl, title);
  return sheetName === 'previews' ? { label: row.title, url: row.url, device: 'desktop' } : row;
}

/** Rows that already open this folder in some editor; setup leaves those alone. */
export function existingEditorPath(raw, { org, site, root }) {
  const folder = `/${org}/${site}${root}`;
  const rows = asMultiSheet(raw).data?.data ?? [];
  return rows.find((r) => r.key === 'editor.path' && String(r.value).split('=')[0] === folder) ?? null;
}

export const channelKey = (row) => {
  try {
    return new URL(row.url).origin;
  } catch {
    return String(row.url);
  }
};

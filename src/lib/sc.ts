/*
 * sc.ts: everything an app needs to read AEM Edge Delivery structured content, and (chapter 4)
 * to make it editable in SC Studio. One file, no dependencies: copy it into your app together
 * with the generated schemas.gen.ts (npm run schemas).
 *
 *   const adventures = await listRecords('wknd-adventure', { folder: 'adventures', tier });
 *
 * Reads go through the Structured Content API, an experimental Adobe worker, which is why it is
 * isolated in this file. The query index lists a schema's records; each record is then re-read
 * from da-sc, which serves the published (or previewed) record directly, so a publish shows up
 * before the index catches up, and an unpublished record (404) is dropped.
 * Never POST to query.json: a POST rebuilds the index.
 */
import {
  SCHEMAS, type FieldInfo, type SchemaData, type SchemaName,
} from './schemas.gen.ts';
import { contentBase, imageOf, type ScImage } from './sc-image.ts';

export type Tier = 'live' | 'preview';

export interface ScConfig {
  /** DA org and site the content lives in */
  readonly org: string;
  readonly site: string;
  /** the DA folder holding this app's records, e.g. /wknd-next */
  readonly root: string;
  /** the tier read when a request doesn't ask for one */
  readonly tier: Tier;
  readonly api: string;
  readonly daSc: string;
  /** SC Studio's bridge script (chapter 5) */
  readonly bridge: string;
}

type EnvVars = Readonly<Record<string, string | undefined>>;
// on the server, process.env; in a browser app there is none, so pass values in (see docs/react-spa.md)
const serverEnv = (): EnvVars => (typeof process === 'undefined' ? {} : process.env);

/** The configuration, from environment variables (SC_ORG, SC_SITE…) or the values you pass. */
export function scConfig(vars: EnvVars = serverEnv()): ScConfig {
  const env = (name: string, fallback: string): string => vars[name]?.trim() || fallback;
  return {
    org: env('SC_ORG', 'aemxsc'),
    site: env('SC_SITE', 'wknd-adventures'),
    root: env('SC_ROOT', '/wknd-next').replace(/\/+$/, ''),
    tier: env('SC_TIER', 'live') === 'preview' ? 'preview' : 'live',
    api: env('SC_API', 'https://sc-api.adobeaem.workers.dev').replace(/\/+$/, ''),
    daSc: env('SC_DA_SC', 'https://da-sc.adobeaem.workers.dev').replace(/\/+$/, ''),
    bridge: env('SC_BRIDGE_URL', 'https://main--sc-studio--aemxsc.aem.live/bridge.js'),
  };
}

/** The tier a request reads: `?tier=preview` (SC Studio adds it) or the configured default. */
export function tierOf(param: unknown, config: ScConfig = scConfig()): Tier {
  const value = Array.isArray(param) ? param[0] : param;
  return value === 'preview' || value === 'live' ? value : config.tier;
}

/** A link inside the app that keeps the tier, so browsing in SC Studio stays on preview. */
export function linkTo(href: string, tier: Tier, config: ScConfig = scConfig()): string {
  if (tier === config.tier) return href;
  return `${href}${href.includes('?') ? '&' : '?'}tier=${tier}`;
}

export interface ScRecord<S extends SchemaName> {
  readonly schema: S;
  /** the record's DA path, e.g. /wknd-next/adventures/patagonia-w-trek */
  readonly path: string;
  /** the last part of the path, for URLs */
  readonly slug: string;
  /** the record's title in DA */
  readonly title: string;
  readonly data: SchemaData[S];
}

interface RawRecord {
  readonly path?: string;
  readonly metadata?: { readonly schemaName?: string; readonly title?: string };
  readonly data?: Readonly<Record<string, unknown>>;
}

const TIMEOUT_MS = 5000;
/** how long a live read is cached; preview reads are never cached */
export const LIVE_REVALIDATE_SECONDS = 60;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

class NotFound extends Error {}

async function getJson<T>(url: string, tier: Tier): Promise<T> {
  const caching: RequestInit = tier === 'live'
    ? { next: { revalidate: LIVE_REVALIDATE_SECONDS } }
    : { cache: 'no-store' };
  const res = await fetch(url, { ...caching, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) throw new NotFound(url);
  if (!res.ok) throw new Error(`[sc] ${url} returned HTTP ${res.status}`);
  return (await res.json()) as T;
}

const encodePath = (path: string): string => path.split('/').map(encodeURIComponent).join('/');
const slugOf = (path: string): string => path.split('/').pop() ?? '';

/** Turns an API record into a typed one. Field values are as authored: check optional ones. */
export function toRecord<S extends SchemaName>(schema: S, path: string, raw: RawRecord): ScRecord<S> {
  return {
    schema,
    path,
    slug: slugOf(path),
    title: raw.metadata?.title?.trim() || slugOf(path),
    data: (raw.data ?? {}) as unknown as SchemaData[S],
  };
}

interface ReadOptions {
  readonly tier?: Tier;
  /** a folder under the app's root, e.g. 'adventures' */
  readonly folder?: string;
  readonly config?: ScConfig;
}

const folderPath = (config: ScConfig, folder?: string): string => (folder ? `${config.root}/${folder.replace(/^\/+|\/+$/g, '')}` : config.root);

/** One record by path, or null when it isn't published on that tier or has another schema. */
export async function getRecord<S extends SchemaName>(
  schema: S,
  path: string,
  { tier, config = scConfig() }: ReadOptions = {},
): Promise<ScRecord<S> | null> {
  const t = tier ?? config.tier;
  try {
    const raw = await getJson<RawRecord>(`${config.daSc}/${t}/${config.org}/${config.site}${encodePath(path)}`, t);
    return raw.metadata?.schemaName === schema ? toRecord(schema, path, raw) : null;
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

/** A record by its slug in a folder (for /adventures/[slug] pages). Rejects anything but a slug. */
export async function getRecordBySlug<S extends SchemaName>(
  schema: S,
  slug: string,
  options: ReadOptions & { readonly folder: string },
): Promise<ScRecord<S> | null> {
  if (!SLUG.test(slug)) return null;
  const config = options.config ?? scConfig();
  return getRecord(schema, `${folderPath(config, options.folder)}/${slug}`, { ...options, config });
}

/** The published (or previewed) records of a schema in the app's folder, current copy of each. */
export async function listRecords<S extends SchemaName>(
  schema: S,
  { tier, folder, config = scConfig() }: ReadOptions = {},
): Promise<ScRecord<S>[]> {
  const t = tier ?? config.tier;
  const url = new URL(`${config.api}/${t}/${config.org}/${config.site}/query.json`);
  url.searchParams.set('q', `schemaName:${schema}`);
  url.searchParams.set('limit', '500');
  const index = await getJson<{ data?: RawRecord[] }>(url.href, t);
  const prefix = `${folderPath(config, folder)}/`;
  const listed = (index.data ?? []).filter((r) => r.metadata?.schemaName === schema
    && typeof r.path === 'string' && r.path.startsWith(prefix));
  const records = await Promise.all(listed.map(async (r) => {
    const path = r.path as string;
    try {
      return await getRecord(schema, path, { tier: t, config });
    } catch (error) {
      // da-sc unreachable: the index copy is a little older but still right to show
      console.error(`[sc] ${path}: using the index copy`, error);
      return toRecord(schema, path, r);
    }
  }));
  return records.filter((r): r is ScRecord<S> => r !== null);
}

/* ---- Markup for SC Studio (chapter 4) ----
 * SC Studio finds content by two attributes, the same ones Universal Editor uses:
 *   data-content-path  on the element that shows one record (its DA path)
 *   data-aue-prop      on each element that shows one field of it
 * editable() writes them from the schema, so a field name the schema doesn't have is a compile
 * error, and each field's label and editing kind come from the schema too.
 *
 *   const a = editable('wknd-adventure');
 *   <article {...a.record(adventure)}>
 *     <h3 {...a.field('headline')}>{adventure.data.headline}</h3>
 *   </article>
 */

export type FieldName<S extends SchemaName> = Extract<keyof SchemaData[S], string>;

export interface RecordAttributes {
  readonly 'data-content-path': string;
  readonly 'data-aue-model': string;
  readonly 'data-aue-label'?: string;
}

export interface FieldAttributes {
  readonly 'data-aue-prop': string;
  readonly 'data-aue-type': FieldInfo['kind'];
  readonly 'data-aue-label': string;
}

export function editable<S extends SchemaName>(schema: S) {
  const fields = SCHEMAS[schema].fields as Readonly<Record<string, FieldInfo>>;
  return {
    /** on the element that shows the record */
    record(rec: { readonly path: string; readonly title?: string }): RecordAttributes {
      return {
        'data-content-path': rec.path,
        'data-aue-model': schema,
        ...(rec.title ? { 'data-aue-label': rec.title } : {}),
      };
    },
    /** on the element that shows one field's value */
    field(name: FieldName<S>): FieldAttributes {
      const info = fields[name];
      return { 'data-aue-prop': name, 'data-aue-type': info.kind, 'data-aue-label': info.label };
    },
  };
}

/**
 * A record's image, ready for <img src alt>: its `image` field in either shape (a URL, or the
 * standard Image { src, alt } with a path relative to the site), alt falling back to `imageAlt`.
 */
export function recordImage(
  data: { readonly image?: unknown; readonly imageAlt?: string },
  tier: Tier,
  config: ScConfig = scConfig(),
): ScImage {
  const image = imageOf(data.image, contentBase(config.org, config.site, tier));
  return image.src ? { src: image.src, alt: image.alt || data.imageAlt?.trim() || '' } : image;
}

/** Long text as authored: a blank line starts a new paragraph. Render each as a <p>. */
export function paragraphs(text: string | undefined): string[] {
  return (text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

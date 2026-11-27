#!/usr/bin/env node
/**
 * Generates src/lib/schemas.gen.ts from content/schemas/*.schema.json: a TypeScript type per
 * schema, and each field's label and editing kind for SC Studio. Run it after changing a schema:
 *
 *   npm run schemas            write the file
 *   npm run schemas -- --check fail if the file is out of date (for CI)
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from './lib/schema.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMAS = join(ROOT, 'content/schemas');
const OUT = join(ROOT, 'src/lib/schemas.gen.ts');

async function main() {
  const files = (await readdir(SCHEMAS)).filter((f) => f.endsWith('.schema.json'));
  if (!files.length) throw new Error('No schemas in content/schemas.');
  const schemas = {};
  for (const file of files) {
    const name = basename(file, '.schema.json');
    try {
      schemas[name] = JSON.parse(await readFile(join(SCHEMAS, file), 'utf8'));
    } catch (error) {
      throw new Error(`${file} is not valid JSON: ${error.message}`);
    }
  }
  const source = generate(schemas);
  if (process.argv.includes('--check')) {
    const current = await readFile(OUT, 'utf8').catch(() => '');
    if (current !== source) throw new Error('src/lib/schemas.gen.ts is out of date. Run: npm run schemas');
    console.log('schemas.gen.ts is up to date.');
    return;
  }
  await writeFile(OUT, source);
  console.log(`Wrote src/lib/schemas.gen.ts (${files.length} schemas).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

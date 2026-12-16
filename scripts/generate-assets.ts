import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ApiPayload } from './lib/types';
import { writeSocialAssets } from './lib/social-assets';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

async function main(): Promise<void> {
  const apiRaw = await readFile(path.join(PUBLIC_DIR, 'api.json'), 'utf8');
  const api = JSON.parse(apiRaw) as ApiPayload;
  await writeSocialAssets(api, PUBLIC_DIR);
  console.log('Generated public/hero-banner.svg and public/og-card.png (1200x630).');
}

main().catch((err) => {
  console.error('Failed to generate social assets:', err);
  process.exit(1);
});

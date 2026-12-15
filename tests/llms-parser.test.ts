import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import { describe, expect, it } from 'vitest';
import {
  deriveHumanAndMdUrls,
  parseLlmsTxt,
  validateExpectedDomain,
} from '../scripts/lib/llms-parser';
import type { CapabilityKey, ProviderRegistryYaml } from '../scripts/lib/types';

describe('providers/*.yaml registry validation', () => {
  it('parses all curated YAML provider files cleanly with all 7 capability columns', async () => {
    const providersDir = path.resolve(process.cwd(), 'providers');
    const files = (await readdir(providersDir)).filter((f) => f.endsWith('.yaml'));
    expect(files.length).toBeGreaterThanOrEqual(12);

    const requiredKeys: CapabilityKey[] = [
      'prompt_caching',
      'tool_calling',
      'structured_outputs',
      'agents_subagents',
      'compaction_context',
      'mcp',
      'evals',
    ];

    for (const file of files) {
      const raw = await readFile(path.join(providersDir, file), 'utf8');
      const parsed = YAML.parse(raw) as ProviderRegistryYaml;
      expect(parsed.id, `${file} id`).toBeTruthy();
      expect(parsed.name, `${file} name`).toBeTruthy();
      expect(parsed.canonicalSdks.length, `${file} canonicalSdks`).toBeGreaterThan(0);
      expect(parsed.deprecatedTraps.length, `${file} deprecatedTraps`).toBeGreaterThan(0);
      for (const key of requiredKeys) {
        expect(parsed.capabilities[key], `${file} missing capability ${key}`).toBeDefined();
      }
    }
  });
});

describe('validateExpectedDomain', () => {
  it('accepts exact domain and subdomains while rejecting unrelated redirect hosts', () => {
    expect(
      validateExpectedDomain('https://platform.claude.com/docs/llms.txt', ['platform.claude.com']),
    ).toBe(true);
    expect(
      validateExpectedDomain('https://sub.developers.openai.com/llms.txt', [
        'developers.openai.com',
      ]),
    ).toBe(true);
    expect(
      validateExpectedDomain('https://docs.grok.com/llms.txt', ['cursor.com', 'docs.cursor.com']),
    ).toBe(false);
  });
});

describe('deriveHumanAndMdUrls', () => {
  it('derives clean human URLs and preserves raw .md URLs including query parameters', () => {
    expect(
      deriveHumanAndMdUrls('https://developers.openai.com/api/docs/guides/function-calling.md'),
    ).toEqual({
      url: 'https://developers.openai.com/api/docs/guides/function-calling',
      mdUrl: 'https://developers.openai.com/api/docs/guides/function-calling.md',
    });

    expect(
      deriveHumanAndMdUrls('https://aistudio.google.com/docs/caching.md?generate-content=true'),
    ).toEqual({
      url: 'https://aistudio.google.com/docs/caching?generate-content=true',
      mdUrl: 'https://aistudio.google.com/docs/caching.md?generate-content=true',
    });

    expect(
      deriveHumanAndMdUrls(
        'https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/index.md',
      ),
    ).toEqual({
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/transports',
      mdUrl: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/index.md',
    });
  });
});

describe('parseLlmsTxt', () => {
  it('parses headings, relative URLs, descriptions, deduplicates, and ignores code fences', () => {
    const sample = `
# Sample Provider Docs

> Official documentation index.

## Core Guides
- [Quickstart](/docs/quickstart.md): Get started in 5 minutes.
- [Prompt Caching](https://example.com/docs/prompt-caching.md) - Save up to 90% on input tokens

### Advanced
- [Subagents](subagents.md): Isolate context windows.
- [Quickstart Duplicate](/docs/quickstart.md): Duplicate should be ignored.
- [Anchor Only](#overview): Should be ignored.

\`\`\`markdown
- [Fake Code Block Link](https://example.com/docs/fake.md): Inside fenced code block
\`\`\`
`;

    const docs = parseLlmsTxt(sample, 'https://example.com/docs/llms.txt');
    expect(docs).toHaveLength(3);

    const byTitle = Object.fromEntries(docs.map((d) => [d.title, d]));

    expect(byTitle['Quickstart']).toEqual({
      title: 'Quickstart',
      url: 'https://example.com/docs/quickstart',
      mdUrl: 'https://example.com/docs/quickstart.md',
      section: 'Core Guides',
      description: 'Get started in 5 minutes.',
    });

    expect(byTitle['Prompt Caching']?.section).toBe('Core Guides');
    expect(byTitle['Prompt Caching']?.description).toBe('Save up to 90% on input tokens');

    expect(byTitle['Subagents']).toEqual({
      title: 'Subagents',
      url: 'https://example.com/docs/subagents',
      mdUrl: 'https://example.com/docs/subagents.md',
      section: 'Core Guides › Advanced',
      description: 'Isolate context windows.',
    });
  });
});

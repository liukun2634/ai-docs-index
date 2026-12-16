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
    expect(files.length).toBe(16);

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

    expect(deriveHumanAndMdUrls('https://ai-sdk.dev/docs/agents/overview')).toEqual({
      url: 'https://ai-sdk.dev/docs/agents/overview',
      mdUrl: 'https://ai-sdk.dev/docs/agents/overview.md',
    });

    expect(
      deriveHumanAndMdUrls(
        'https://docs.mistral.ai/llms/inference/conversations/function-calling/llms.txt',
      ),
    ).toEqual({
      url: 'https://docs.mistral.ai/inference/conversations/function-calling',
      mdUrl: 'https://docs.mistral.ai/llms/inference/conversations/function-calling/llms.txt',
    });

    expect(
      deriveHumanAndMdUrls(
        'https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/overview',
      ),
    ).toEqual({
      url: 'https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/overview',
      mdUrl:
        'https://docs.github.com/api/article/body?pathname=%2Fen%2Fcopilot%2Fhow-tos%2Fcopilot-cli%2Fuse-copilot-cli%2Foverview',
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

  it('parses YAML frontmatter doc bundles (ai-sdk.dev style) while ignoring inline body bullets and standalone horizontal rules', () => {
    const bundleSample = `
# AI SDK Full Bundle

---
title: "Tools and Tool Calling"
description: Learn how to define Zod tools and multi-step loops.
url: "https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling"
docs_index: /llms.txt
---

Here is the full article body:
- [Unrelated External Link](https://www.promptingguide.ai/techniques): Should NOT be indexed from prose body!

---
title: Building Agents
description: Build ToolLoopAgent workflows.
url: "https://ai-sdk.dev/docs/agents/overview"
---

More article body text.
`;

    const docs = parseLlmsTxt(bundleSample, 'https://ai-sdk.dev/llms.txt');
    expect(docs).toHaveLength(2);
    expect(docs[0]).toEqual({
      title: 'Building Agents',
      url: 'https://ai-sdk.dev/docs/agents/overview',
      mdUrl: 'https://ai-sdk.dev/docs/agents/overview.md',
      section: 'agents',
      description: 'Build ToolLoopAgent workflows.',
    });
    expect(docs[1]).toEqual({
      title: 'Tools and Tool Calling',
      url: 'https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling',
      mdUrl: 'https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling.md',
      section: 'ai-sdk-core',
      description: 'Learn how to define Zod tools and multi-step loops.',
    });

    // Standalone Markdown horizontal rule (---) should not suppress standard link list parsing
    const hrListSample = `
# Pydantic AI

---

## Core Concepts
- [Structured Output](https://pydantic.dev/docs/ai/core-concepts/output/index.md): Validated outputs.
`;
    const hrDocs = parseLlmsTxt(hrListSample, 'https://ai.pydantic.dev/llms.txt');
    expect(hrDocs).toHaveLength(1);
    expect(hrDocs[0].url).toBe('https://pydantic.dev/docs/ai/core-concepts/output');
  });
});

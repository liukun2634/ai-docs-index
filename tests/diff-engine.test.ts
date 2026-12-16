import { describe, expect, it } from 'vitest';
import {
  buildChangesPayload,
  diffProviderDocs,
  mergeHistoryEvents,
} from '../scripts/lib/diff-engine';
import { generateAtomFeed } from '../scripts/lib/feed-generator';
import { parseGithubAtomFeed } from '../scripts/lib/releases-parser';
import type { ProviderRegistryYaml, ProviderSnapshot } from '../scripts/lib/types';

const baseSnapshot: ProviderSnapshot = {
  providerId: 'openai',
  providerName: 'OpenAI',
  syncedAt: '2026-12-10T00:00:00.000Z',
  llmsTxtStatus: 'ok',
  llmsTxtUrls: ['https://developers.openai.com/llms.txt'],
  docCount: 2,
  docs: [
    {
      title: 'Quickstart',
      url: 'https://developers.openai.com/api/docs/quickstart',
      mdUrl: 'https://developers.openai.com/api/docs/quickstart.md',
      section: 'Start here',
      description: 'Initial summary',
    },
    {
      title: 'Legacy Assistants',
      url: 'https://developers.openai.com/api/docs/assistants',
      mdUrl: 'https://developers.openai.com/api/docs/assistants.md',
      section: 'Legacy',
    },
  ],
  releases: [],
};

describe('diffProviderDocs', () => {
  it('emits zero synthetic events on initial baseline sync', () => {
    expect(diffProviderDocs(null, baseSnapshot, 'model_lab')).toEqual([]);
  });

  it('detects added, updated, and removed docs accurately on subsequent healthy syncs', () => {
    const nextSnapshot: ProviderSnapshot = {
      ...baseSnapshot,
      syncedAt: '2026-12-15T12:00:00.000Z',
      docCount: 2,
      docs: [
        {
          title: 'Quickstart (Responses API)',
          url: 'https://developers.openai.com/api/docs/quickstart',
          mdUrl: 'https://developers.openai.com/api/docs/quickstart.md',
          section: 'Start here',
          description: 'Updated summary',
        },
        {
          title: 'Compaction Guide',
          url: 'https://developers.openai.com/api/docs/guides/compaction',
          mdUrl: 'https://developers.openai.com/api/docs/guides/compaction.md',
          section: 'Guides',
          description: 'Server-side compaction',
        },
      ],
    };

    const diffs = diffProviderDocs(baseSnapshot, nextSnapshot, 'model_lab');
    expect(diffs).toHaveLength(3);
    expect(diffs.map((d) => d.kind).sort()).toEqual(['doc_added', 'doc_removed', 'doc_updated']);
  });

  it('suppresses false removal churn when an upstream llms.txt endpoint is temporarily unreachable', () => {
    const unreachableNext: ProviderSnapshot = {
      ...baseSnapshot,
      syncedAt: '2026-12-15T12:00:00.000Z',
      llmsTxtStatus: 'unreachable',
    };

    expect(diffProviderDocs(baseSnapshot, unreachableNext, 'model_lab')).toEqual([]);
  });
});

describe('velocity & Atom feed generation', () => {
  it('computes 7d and 30d window counts and generates valid escaped XML', () => {
    const atomSample = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>tag:github.com,2008:Repository/1/v3.69.1</id>
    <updated>2026-12-14T22:08:00Z</updated>
    <link rel="alternate" type="text/html" href="https://github.com/openai/openai-python/releases/tag/v3.69.1"/>
    <title>v3.69.1</title>
    <content type="html">&lt;p&gt;Support Responses &amp;amp; Compaction &lt;code&gt;v2&lt;/code&gt;&lt;/p&gt;</content>
  </entry>
</feed>`;

    const releases = parseGithubAtomFeed(atomSample, 'openai', 'OpenAI', 'openai/openai-python');
    expect(releases).toHaveLength(1);
    expect(releases[0].tag).toBe('v3.69.1');
    expect(releases[0].summary).toContain('Support Responses & Compaction v2');

    const snapWithRel: ProviderSnapshot = {
      ...baseSnapshot,
      syncedAt: '2026-12-15T00:00:00.000Z',
      releases,
    };

    const mockRegistry: ProviderRegistryYaml = {
      id: 'openai',
      name: 'OpenAI',
      category: 'model_lab',
      order: 1,
      tagline: 'Test',
      docsHomeUrl: 'https://developers.openai.com',
      canonicalSdks: [],
      deprecatedTraps: [],
      capabilities: {
        prompt_caching: { status: 'supported', label: 'Yes' },
        tool_calling: { status: 'supported', label: 'Yes' },
        structured_outputs: { status: 'supported', label: 'Yes' },
        agents_subagents: { status: 'supported', label: 'Yes' },
        compaction_context: { status: 'supported', label: 'Yes' },
        mcp: { status: 'supported', label: 'Yes' },
        evals: { status: 'supported', label: 'Yes' },
      },
      highlights: [],
    };

    const history = mergeHistoryEvents([], [
      {
        id: 'doc_added:openai:compaction:2026-12-13',
        kind: 'doc_added',
        providerId: 'openai',
        providerName: 'OpenAI',
        providerCategory: 'model_lab',
        title: 'Compaction & Memory <beta>',
        summary: 'Server-side & standalone compaction',
        url: 'https://developers.openai.com/api/docs/guides/compaction',
        mdUrl: 'https://developers.openai.com/api/docs/guides/compaction.md',
        timestamp: '2026-12-13T10:00:00.000Z',
      },
    ]);

    const payload = buildChangesPayload(
      [mockRegistry],
      new Map([['openai', snapWithRel]]),
      history,
      '2026-12-15T12:00:00.000Z',
    );

    expect(payload.windowSummary.docChanges7d).toBe(1);
    expect(payload.windowSummary.releases7d).toBe(1);
    expect(payload.velocityByProvider[0].total7d).toBe(2);

    const xml = generateAtomFeed(
      payload.events,
      'https://liukun2634.github.io/ai-docs-index/',
      '2026-12-15T12:00:00.000Z',
    );
    expect(xml).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
    expect(xml).toContain('Compaction &amp; Memory &lt;beta&gt;');
  });

  it('caps monorepo release bursts in feed events to 2 per (provider, day) while preserving raw velocity counts and prioritizing releaseTagPrefix', () => {
    const burstReleases = [
      {
        id: 'r1',
        providerId: 'vercel-ai-sdk',
        providerName: 'Vercel AI SDK',
        repo: 'vercel/ai',
        tag: '@ai-sdk/zai@2.0.5',
        title: '@ai-sdk/zai@2.0.5',
        url: 'https://github.com/vercel/ai/releases/tag/1',
        publishedAt: '2026-12-15T18:05:00Z',
        summary: 'Patch',
      },
      {
        id: 'r2',
        providerId: 'vercel-ai-sdk',
        providerName: 'Vercel AI SDK',
        repo: 'vercel/ai',
        tag: '@ai-sdk/react@2.0.5',
        title: '@ai-sdk/react@2.0.5',
        url: 'https://github.com/vercel/ai/releases/tag/2',
        publishedAt: '2026-12-15T18:04:00Z',
        summary: 'Patch',
      },
      {
        id: 'r3',
        providerId: 'vercel-ai-sdk',
        providerName: 'Vercel AI SDK',
        repo: 'vercel/ai',
        tag: 'ai@6.1.0',
        title: 'ai@6.1.0',
        url: 'https://github.com/vercel/ai/releases/tag/3',
        publishedAt: '2026-12-15T18:01:00Z',
        summary: 'Core SDK release',
      },
      {
        id: 'r4',
        providerId: 'vercel-ai-sdk',
        providerName: 'Vercel AI SDK',
        repo: 'vercel/ai',
        tag: '@ai-sdk/mcp@1.1.0',
        title: '@ai-sdk/mcp@1.1.0',
        url: 'https://github.com/vercel/ai/releases/tag/4',
        publishedAt: '2026-12-15T18:00:00Z',
        summary: 'MCP client',
      },
    ];

    const burstSnap: ProviderSnapshot = {
      ...baseSnapshot,
      providerId: 'vercel-ai-sdk',
      providerName: 'Vercel AI SDK',
      syncedAt: '2026-12-15T20:00:00.000Z',
      releases: burstReleases,
    };

    const burstReg: ProviderRegistryYaml = {
      id: 'vercel-ai-sdk',
      name: 'Vercel AI SDK',
      category: 'framework',
      order: 11,
      tagline: 'AI SDK',
      docsHomeUrl: 'https://ai-sdk.dev/docs/introduction',
      canonicalSdks: [
        {
          language: 'TypeScript',
          packageName: 'ai',
          installCmd: 'npm install ai',
          repo: 'vercel/ai',
          releaseTagPrefix: 'ai@',
          docsUrl: 'https://ai-sdk.dev/docs/introduction',
        },
      ],
      deprecatedTraps: [],
      capabilities: {
        prompt_caching: { status: 'supported', label: 'Yes' },
        tool_calling: { status: 'supported', label: 'Yes' },
        structured_outputs: { status: 'supported', label: 'Yes' },
        agents_subagents: { status: 'supported', label: 'Yes' },
        compaction_context: { status: 'supported', label: 'Yes' },
        mcp: { status: 'supported', label: 'Yes' },
        evals: { status: 'supported', label: 'Yes' },
      },
      highlights: [],
    };

    const payload = buildChangesPayload(
      [burstReg],
      new Map([['vercel-ai-sdk', burstSnap]]),
      [],
      '2026-12-15T20:00:00.000Z',
    );

    expect(payload.windowSummary.releases7d).toBe(4);
    const feedReleaseTags = payload.events
      .filter((e) => e.kind === 'sdk_release')
      .map((e) => e.tag);
    expect(feedReleaseTags).toHaveLength(2);
    expect(feedReleaseTags).toContain('ai@6.1.0');
    expect(feedReleaseTags).not.toContain('@ai-sdk/react@2.0.5');
  });
});

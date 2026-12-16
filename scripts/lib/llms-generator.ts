import type { ApiPayload } from './types';

/**
 * Generates a standard-compliant /llms.txt index for ai-docs-index itself,
 * enabling coding agents and LLM tools to discover all machine-readable feeds,
 * official upstream llms.txt & Docs MCP endpoints, canonical SDKs, and deprecated traps.
 */
export function generateSelfLlmsTxt(api: ApiPayload): string {
  const lines: string[] = [
    '# ai-docs-index',
    '',
    `> Zero-backend directory indexing ${api.stats.totalIndexedDocs.toLocaleString('en-US')} official AI & Agent engineering Markdown docs across ${api.stats.totalProviders} ecosystems, with 12-hour llms.txt diff tracking, cross-vendor capability jump links, canonical SDK release versions, and anti-hallucination guardrails.`,
    '',
    '## Machine-Readable Feeds & Portable Agent Skill',
    '',
    `- [Static JSON Registry & Catalog (api.json)](${api.siteUrl}api.json): Full machine-readable catalog of ${api.stats.totalProviders} providers, ${api.stats.totalIndexedDocs.toLocaleString('en-US')} indexed .md URLs, capability matrix links, canonical SDKs, and deprecated traps.`,
    `- [12-Hour Doc Diffs & SDK Releases (changes.json)](${api.siteUrl}changes.json): Deterministic 7d/30d documentation diff events and canonical GitHub SDK releases.`,
    `- [Atom / RSS Feed (feed.xml)](${api.siteUrl}feed.xml): Subscribe to newly added/updated official AI engineering docs and SDK releases.`,
    `- [Portable Agent Skill (SKILL.md)](${api.skillInstall.rawSkillUrl}): Install via \`${api.skillInstall.npx}\` for Claude Code, GitHub Copilot, Cursor, and OpenAI Codex.`,
    `- [GitHub Repository](${api.repoUrl}): Curated YAML provider registry (\`providers/*.yaml\`) and sync engine.`,
    '',
    '## Official Upstream llms.txt & Docs MCP Directory',
    '',
  ];

  for (const p of api.providers) {
    const primaryUrl = p.llmsTxt?.url ?? p.docsHomeUrl;
    const countNote =
      p.indexedDocCount > 0
        ? `${p.indexedDocCount.toLocaleString('en-US')} synced .md pages`
        : 'curated official specs';
    const mcpNote = p.docsMcpServer
      ? ` | Official Docs MCP (${p.docsMcpServer.transport}): ${p.docsMcpServer.url}`
      : '';
    lines.push(`- [${p.name}](${primaryUrl}): ${p.tagline} (${countNote}${mcpNote})`);
    for (const extra of p.llmsTxt?.extraUrls ?? []) {
      lines.push(`  - [${p.name} Companion llms.txt](${extra}): Secondary official Markdown index.`);
    }
  }

  lines.push('', '## Canonical SDKs & Preferred Entrypoints', '');

  for (const p of api.providers) {
    for (const sdk of p.canonicalSdks) {
      const ver = sdk.latestVersion ? ` (${sdk.latestVersion})` : '';
      const pref = sdk.preferredApi ? ` — Preferred API: \`${sdk.preferredApi}\`` : '';
      lines.push(
        `- [${p.name} — ${sdk.packageName} (${sdk.language})](${sdk.docsUrl}): Install via \`${sdk.installCmd}\`${ver}${pref}`,
      );
    }
  }

  lines.push('', '## Critical Deprecated-Package & Hallucination Traps to Avoid', '');

  for (const p of api.providers) {
    for (const trap of p.deprecatedTraps) {
      const targetUrl = trap.migrationUrl || p.docsHomeUrl;
      lines.push(
        `- [${p.name} — AVOID: ${trap.legacyTarget}](${targetUrl}): [${trap.severity.toUpperCase()}] Use instead: ${trap.replacement}. (${trap.reason})`,
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}

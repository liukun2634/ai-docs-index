import type { ChangeEvent } from './types';

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateAtomFeed(
  events: ChangeEvent[],
  siteUrl: string,
  generatedAt: string,
): string {
  const feedItems = events
    .filter((e) => e.kind !== 'curated_highlight')
    .slice(0, 60);

  const updated = feedItems[0]?.timestamp ?? generatedAt;
  const normalizedSite = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;

  const entriesXml = feedItems
    .map((ev) => {
      const kindBadge =
        ev.kind === 'sdk_release'
          ? 'SDK Release'
          : ev.kind === 'doc_added'
            ? 'New Doc'
            : ev.kind === 'doc_updated'
              ? 'Updated Doc'
              : 'Removed Doc';
      const fullTitle = `[${ev.providerName} · ${kindBadge}] ${ev.title}`;
      const mdSuffix = ev.mdUrl ? ` (Raw Markdown: ${ev.mdUrl})` : '';

      return [
        '  <entry>',
        `    <id>${escapeXml(`urn:ai-docs-index:${ev.id}`)}</id>`,
        `    <title>${escapeXml(fullTitle)}</title>`,
        `    <link href="${escapeXml(ev.url)}" rel="alternate" />`,
        `    <updated>${escapeXml(ev.timestamp)}</updated>`,
        `    <category term="${escapeXml(ev.kind)}" label="${escapeXml(kindBadge)}" />`,
        `    <summary>${escapeXml(`${ev.summary}${mdSuffix}`)}</summary>`,
        '  </entry>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '  <title>AI Docs Index — Official AI &amp; Agent Engineering Docs Feed</title>',
    '  <subtitle>Live llms.txt documentation diffs and canonical SDK releases across OpenAI, Anthropic, Gemini, MCP, Claude Code, Codex, and Agent ecosystems.</subtitle>',
    `  <id>${escapeXml(normalizedSite)}</id>`,
    `  <link href="${escapeXml(normalizedSite)}" rel="alternate" />`,
    `  <link href="${escapeXml(`${normalizedSite}feed.xml`)}" rel="self" type="application/atom+xml" />`,
    `  <updated>${escapeXml(updated)}</updated>`,
    entriesXml,
    '</feed>',
    '',
  ].join('\n');
}

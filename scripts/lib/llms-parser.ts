import type { IndexedDoc } from './types';

export function validateExpectedDomain(finalUrl: string, expectedDomains: string[]): boolean {
  if (expectedDomains.length === 0) return true;
  try {
    const hostname = new URL(finalUrl).hostname.toLowerCase();
    return expectedDomains.some((domain) => {
      const normalized = domain.toLowerCase().trim();
      return hostname === normalized || hostname.endsWith(`.${normalized}`);
    });
  } catch {
    return false;
  }
}

export function deriveHumanAndMdUrls(resolvedHref: string): { url: string; mdUrl: string | null } {
  try {
    const parsed = new URL(resolvedHref);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    if (pathLower.endsWith('/llms.txt') || pathLower.endsWith('/llms-full.txt')) {
      return { url: parsed.toString(), mdUrl: parsed.toString() };
    }

    if (host === 'raw.githubusercontent.com') {
      return { url: parsed.toString(), mdUrl: parsed.toString() };
    }

    if (pathLower.endsWith('.md') || pathLower.endsWith('.mdx')) {
      const mdUrl = parsed.toString();
      const humanParsed = new URL(parsed.toString());
      if (humanParsed.pathname.toLowerCase().endsWith('/index.md')) {
        humanParsed.pathname = humanParsed.pathname.slice(0, -'/index.md'.length) || '/';
      } else if (humanParsed.pathname.toLowerCase().endsWith('.mdx')) {
        humanParsed.pathname = humanParsed.pathname.slice(0, -4);
      } else {
        humanParsed.pathname = humanParsed.pathname.slice(0, -3);
      }
      return { url: humanParsed.toString(), mdUrl };
    }

    return { url: parsed.toString(), mdUrl: null };
  } catch {
    return { url: resolvedHref, mdUrl: null };
  }
}

export function parseLlmsTxt(rawText: string, baseUrl: string): IndexedDoc[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const seenKeys = new Map<string, IndexedDoc>();

  let h2 = '';
  let h3 = '';
  let inCodeFence = false;

  const linkLineRegex =
    /^\s*(?:[-*+]|\d+\.)\s+\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)(?:\s*(?::|—|–|-)\s*(.+))?\s*$/;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence || !trimmed) continue;

    if (trimmed.startsWith('## ')) {
      h2 = trimmed.slice(3).trim();
      h3 = '';
      continue;
    }
    if (trimmed.startsWith('### ')) {
      h3 = trimmed.slice(4).trim();
      continue;
    }

    const match = rawLine.match(linkLineRegex);
    if (!match) continue;

    const rawTitle = match[1].trim();
    const rawHref = match[2].trim();
    const rawDesc = match[3]?.trim();

    if (!rawTitle || !rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:')) {
      continue;
    }

    let resolvedHref: string;
    try {
      resolvedHref = new URL(rawHref, baseUrl).toString();
      const protocol = new URL(resolvedHref).protocol;
      if (protocol !== 'http:' && protocol !== 'https:') continue;
    } catch {
      continue;
    }

    const { url, mdUrl } = deriveHumanAndMdUrls(resolvedHref);
    const dedupeKey = mdUrl ?? url;
    const section = h2 && h3 ? `${h2} › ${h3}` : h2 || h3 || 'General';

    if (!seenKeys.has(dedupeKey)) {
      const entry: IndexedDoc = {
        title: rawTitle,
        url,
        mdUrl,
        section,
      };
      if (rawDesc) {
        entry.description = rawDesc.length > 220 ? `${rawDesc.slice(0, 217)}...` : rawDesc;
      }
      seenKeys.set(dedupeKey, entry);
    }
  }

  return Array.from(seenKeys.values()).sort((a, b) =>
    (a.mdUrl ?? a.url).localeCompare(b.mdUrl ?? b.url),
  );
}

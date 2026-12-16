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

    if (host === 'docs.mistral.ai') {
      const mistralMatch = parsed.pathname.match(/^\/llms\/(.+)\/llms\.txt$/);
      if (mistralMatch) {
        return {
          url: `https://docs.mistral.ai/${mistralMatch[1]}`,
          mdUrl: parsed.toString(),
        };
      }
    }

    if (host === 'docs.github.com' && parsed.pathname.startsWith('/en/')) {
      return {
        url: parsed.toString(),
        mdUrl: `https://docs.github.com/api/article/body?pathname=${encodeURIComponent(parsed.pathname)}`,
      };
    }

    if (
      host === 'ai-sdk.dev' &&
      parsed.pathname.startsWith('/docs/') &&
      !pathLower.endsWith('.md') &&
      !pathLower.endsWith('.mdx')
    ) {
      return {
        url: parsed.toString(),
        mdUrl: `${parsed.origin}${parsed.pathname}.md`,
      };
    }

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

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').trim();
  }
  return trimmed;
}

export function deriveSectionFromUrl(resolvedUrl: string): string {
  try {
    const segments = new URL(resolvedUrl).pathname.split('/').filter(Boolean);
    if (segments.length === 0) return 'General';
    if (segments[0] === 'docs' && segments.length >= 3) {
      return segments[1];
    }
    return segments[0];
  } catch {
    return 'General';
  }
}

export function parseLlmsTxt(rawText: string, baseUrl: string): IndexedDoc[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const seenKeys = new Map<string, IndexedDoc>();

  let h2 = '';
  let h3 = '';
  let inCodeFence = false;
  let inBundledDocBody = false;

  const linkLineRegex =
    /^\s*(?:[-*+]|\d+\.)\s+\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)(?:\s*(?::|—|–|-)\s*(.+))?\s*$/;
  const frontmatterKvRegex = /^([A-Za-z0-9_-]+):\s*(.*)$/;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    // Support concatenated YAML frontmatter doc bundles (e.g., https://ai-sdk.dev/llms.txt)
    if (trimmed === '---') {
      let closingIdx = -1;
      const fields: Record<string, string> = {};
      let validFrontmatter = true;

      for (let j = i + 1; j < Math.min(lines.length, i + 16); j++) {
        const innerTrimmed = lines[j].trim();
        if (innerTrimmed === '---') {
          closingIdx = j;
          break;
        }
        if (!innerTrimmed) continue;
        const kvMatch = innerTrimmed.match(frontmatterKvRegex);
        if (!kvMatch) {
          validFrontmatter = false;
          break;
        }
        fields[kvMatch[1].toLowerCase()] = stripWrappingQuotes(kvMatch[2]);
      }

      if (closingIdx > i + 1 && validFrontmatter && fields.title && fields.url) {
        i = closingIdx;
        inBundledDocBody = true;

        if (!fields.url.startsWith('#') && !fields.url.startsWith('mailto:')) {
          try {
            const resolvedHref = new URL(fields.url, baseUrl).toString();
            const protocol = new URL(resolvedHref).protocol;
            if (protocol === 'http:' || protocol === 'https:') {
              const { url, mdUrl } = deriveHumanAndMdUrls(resolvedHref);
              const dedupeKey = mdUrl ?? url;
              if (!seenKeys.has(dedupeKey)) {
                const entry: IndexedDoc = {
                  title: fields.title,
                  url,
                  mdUrl,
                  section: deriveSectionFromUrl(url),
                };
                if (fields.description) {
                  entry.description =
                    fields.description.length > 220
                      ? `${fields.description.slice(0, 217)}...`
                      : fields.description;
                }
                seenKeys.set(dedupeKey, entry);
              }
            }
          } catch {
            // Ignore malformed frontmatter URLs
          }
        }
        continue;
      }
    }

    if (!trimmed || inBundledDocBody) continue;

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

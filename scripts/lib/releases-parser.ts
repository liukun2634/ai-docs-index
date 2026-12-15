import type { SdkReleaseItem } from './types';

function decodeEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export function stripHtmlToSummary(htmlOrText: string, maxLen = 180): string {
  // Atom <content type="html"> escapes HTML entities inside XML, so decode outer XML first, strip tags, then decode inner HTML entities.
  const outerDecoded = decodeEntities(htmlOrText);
  const withoutTags = outerDecoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  const plain = decodeEntities(withoutTags).replace(/\s+/g, ' ').trim();
  if (!plain) return 'Official SDK release published on GitHub.';
  return plain.length > maxLen ? `${plain.slice(0, maxLen - 3)}...` : plain;
}

export function parseGithubAtomFeed(
  xml: string,
  providerId: string,
  providerName: string,
  repo: string,
  limit = 6,
): SdkReleaseItem[] {
  const entries: SdkReleaseItem[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;

  for (const match of xml.matchAll(entryRegex)) {
    if (entries.length >= limit) break;
    const block = match[1];

    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/);
    const updatedMatch = block.match(/<updated>([\s\S]*?)<\/updated>/);
    const linkMatch = block.match(/<link[^>]*href="([^"]+)"[^>]*\/?>/);
    const contentMatch = block.match(/<content[^>]*>([\s\S]*?)<\/content>/);

    const url = linkMatch?.[1]?.trim() ?? `https://github.com/${repo}/releases`;
    const tagFromUrl = url.includes('/releases/tag/')
      ? decodeURIComponent(url.split('/releases/tag/')[1] ?? '').trim()
      : '';
    const rawTitle = decodeEntities(titleMatch?.[1]?.trim() ?? tagFromUrl ?? 'Release');
    const tag = tagFromUrl || rawTitle;
    const publishedAt = updatedMatch?.[1]?.trim() ?? new Date(0).toISOString();
    const summary = stripHtmlToSummary(contentMatch?.[1] ?? '');

    entries.push({
      id: `release:${repo}:${tag}`,
      providerId,
      providerName,
      repo,
      tag,
      title: `${repo.split('/')[1]} ${rawTitle}`,
      url,
      publishedAt,
      summary,
    });
  }

  return entries;
}

export async function fetchRepoReleases(
  providerId: string,
  providerName: string,
  repo: string,
  limit = 5,
): Promise<SdkReleaseItem[]> {
  const headers: Record<string, string> = {
    'User-Agent': 'ai-docs-index/1.0 (+https://github.com/liukun2634/ai-docs-index)',
  };

  if (process.env.GITHUB_TOKEN) {
    try {
      const apiRes = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=${limit}`, {
        headers: {
          ...headers,
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        },
        signal: AbortSignal.timeout(10000),
      });
      if (apiRes.ok) {
        const data = (await apiRes.json()) as Array<{
          tag_name: string;
          name: string | null;
          html_url: string;
          published_at: string | null;
          created_at: string;
          body: string | null;
          draft?: boolean;
        }>;
        return data
          .filter((r) => !r.draft)
          .slice(0, limit)
          .map((r) => ({
            id: `release:${repo}:${r.tag_name}`,
            providerId,
            providerName,
            repo,
            tag: r.tag_name,
            title: `${repo.split('/')[1]} ${r.name?.trim() || r.tag_name}`,
            url: r.html_url,
            publishedAt: r.published_at || r.created_at,
            summary: stripHtmlToSummary(r.body ?? ''),
          }));
      }
    } catch {
      // Fall through to Atom feed
    }
  }

  try {
    const atomRes = await fetch(`https://github.com/${repo}/releases.atom`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!atomRes.ok) return [];
    const xml = await atomRes.text();
    return parseGithubAtomFeed(xml, providerId, providerName, repo, limit);
  } catch {
    return [];
  }
}

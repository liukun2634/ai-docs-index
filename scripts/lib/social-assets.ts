import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { ApiPayload } from './types';

function xmlEsc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(n: number): string {
  return n.toLocaleString('en-US');
}

export interface HeroBannerSvgOptions {
  rounded?: boolean;
}

export function buildHeroBannerSvg(
  api: ApiPayload,
  opts: HeroBannerSvgOptions = {},
): string {
  const rounded = opts.rounded ?? true;
  const outerRx = rounded ? 18 : 0;
  const borderRx = rounded ? 17 : 0;
  const docsCount = fmtNum(api.stats.totalIndexedDocs);
  const totalProviders = api.stats.totalProviders;
  const liveLlms = api.stats.providersWithLlmsTxt;
  const docsMcp = api.stats.providersWithDocsMcp;

  const docCountOf = (id: string, fallback: number): string => {
    const found = api.providers.find((p) => p.id === id);
    return fmtNum(found?.indexedDocCount || fallback);
  };

  const previewRows = [
    {
      name: 'OpenAI',
      cat: 'Lab',
      catFill: '#e0f2fe',
      catStroke: '#bae6fd',
      catText: '#0369a1',
      docs: `${docCountOf('openai', 294)} .md`,
      pillars: 'Responses API · Compaction · Agents',
    },
    {
      name: 'Anthropic',
      cat: 'Lab',
      catFill: '#e0f2fe',
      catStroke: '#bae6fd',
      catText: '#0369a1',
      docs: `${docCountOf('anthropic', 1166)} .md`,
      pillars: 'Prompt Cache · Docs MCP · Thinking',
    },
    {
      name: 'Google Gemini',
      cat: 'Lab',
      catFill: '#e0f2fe',
      catStroke: '#bae6fd',
      catText: '#0369a1',
      docs: `${docCountOf('google-gemini', 418)} .md`,
      pillars: 'google-genai · Interactions · MCP',
    },
    {
      name: 'Mistral AI',
      cat: 'Lab',
      catFill: '#e0f2fe',
      catStroke: '#bae6fd',
      catText: '#0369a1',
      docs: `${docCountOf('mistral', 812)} .md`,
      pillars: 'mistralai v1+ · Agents · JSON',
    },
    {
      name: 'GitHub Copilot',
      cat: 'Harness',
      catFill: '#eef2ff',
      catStroke: '#c7d2fe',
      catText: '#4338ca',
      docs: `${docCountOf('github-copilot', 562)} .md`,
      pillars: '.agent.md · SKILL.md · MCP Server',
    },
    {
      name: 'MCP Spec',
      cat: 'Protocol',
      catFill: '#f0fdfa',
      catStroke: '#99f6e4',
      catText: '#0f766e',
      docs: `${docCountOf('mcp', 366)} .md`,
      pillars: 'Streamable HTTP · OAuth 2.1 · Tools',
    },
  ];

  const rowsSvg = previewRows
    .map((row, idx) => {
      const y = 132 + idx * 60;
      return `
    <g transform="translate(656, ${y})">
      <rect x="0" y="0" width="496" height="50" rx="10" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
      <circle cx="18" cy="25" r="4" fill="#0d9488"/>
      <text x="32" y="21" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="14" font-weight="700" fill="#0f172a">${xmlEsc(row.name)}</text>
      <rect x="156" y="8" width="58" height="17" rx="4" fill="${row.catFill}" stroke="${row.catStroke}" stroke-width="1"/>
      <text x="185" y="20" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10" font-weight="700" fill="${row.catText}">${xmlEsc(row.cat)}</text>
      <text x="32" y="39" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" fill="#475569">${xmlEsc(row.pillars)}</text>
      <rect x="334" y="13" width="78" height="24" rx="6" fill="#f0fdfa" stroke="#99f6e4" stroke-width="1"/>
      <text x="373" y="29" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" font-weight="700" fill="#0f766e">${xmlEsc(row.docs)}</text>
      <rect x="420" y="13" width="64" height="24" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
      <text x="452" y="29" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10.5" font-weight="600" fill="#334155">Copy .md</text>
    </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#e2e8f0" stroke-opacity="0.7" stroke-width="1"/>
    </pattern>
    <radialGradient id="glowTeal" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(240 110) rotate(35) scale(540 360)">
      <stop offset="0%" stop-color="#0d9488" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="#0d9488" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowSky" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(960 510) rotate(-20) scale(500 340)">
      <stop offset="0%" stop-color="#0284c7" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="brandBadge" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0d9488"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
    <linearGradient id="accentText" x1="0" y1="0" x2="540" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0d9488"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
    <clipPath id="rightWindowClip">
      <rect x="636" y="48" width="536" height="540" rx="16"/>
    </clipPath>
  </defs>

  <!-- Canvas Background (Daylight Porcelain) -->
  <rect width="1200" height="630" rx="${outerRx}" fill="#f8fafc"/>
  <rect width="1200" height="630" rx="${outerRx}" fill="url(#grid)"/>
  <rect width="1200" height="630" rx="${outerRx}" fill="url(#glowTeal)"/>
  <rect width="1200" height="630" rx="${outerRx}" fill="url(#glowSky)"/>
  <rect x="1" y="1" width="1198" height="628" rx="${borderRx}" stroke="#cbd5e1" stroke-width="2"/>

  <!-- Left Column: Brand + Value Prop + KPIs + CLI -->
  <g transform="translate(52, 48)">
    <!-- Live Status Pill -->
    <rect x="0" y="0" width="356" height="28" rx="14" fill="#f0fdfa" stroke="#99f6e4" stroke-width="1"/>
    <circle cx="16" cy="14" r="4.5" fill="#0d9488"/>
    <text x="29" y="18" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11.5" font-weight="700" fill="#0f766e">ZERO BACKEND · SYNCED EVERY 12H · MIT</text>

    <!-- Logo Row -->
    <g transform="translate(0, 46)">
      <rect x="0" y="0" width="44" height="44" rx="11" fill="url(#brandBadge)"/>
      <text x="22" y="29" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="21" font-weight="800" fill="#ffffff">&gt;_</text>
      <text x="58" y="31" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="28" font-weight="800" fill="#0f172a">ai-docs-index</text>
    </g>

    <!-- Main Headline -->
    <text x="0" y="144" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="40" font-weight="800" fill="#0f172a">Official AI &amp; Agent</text>
    <text x="0" y="192" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="40" font-weight="800" fill="#0f172a">Engineering Docs,</text>
    <text x="0" y="240" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="37" font-weight="800" fill="url(#accentText)">Indexed for Humans &amp; Agents</text>

    <!-- Subtitle -->
    <text x="0" y="276" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="15.5" fill="#475569">Cross-vendor capability jump matrix, raw .md mirrors, canonical SDKs,</text>
    <text x="0" y="299" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="15.5" fill="#475569">anti-hallucination trap cards, and portable Agent Skill.</text>

    <!-- 2x2 KPI Grid -->
    <g transform="translate(0, 322)">
      <rect x="0" y="0" width="268" height="72" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="18" y="33" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="22" font-weight="800" fill="#0d9488">${xmlEsc(docsCount)}+</text>
      <text x="18" y="55" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#475569">Official .md Docs Indexed</text>

      <rect x="284" y="0" width="268" height="72" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="302" y="33" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="22" font-weight="800" fill="#0f172a">${totalProviders} Ecosystems</text>
      <text x="302" y="55" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#475569">Labs, Harnesses, MCP &amp; Frameworks</text>

      <rect x="0" y="84" width="268" height="72" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="18" y="117" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="22" font-weight="800" fill="#0284c7">${liveLlms}/${totalProviders} llms.txt</text>
      <text x="18" y="139" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#475569">+ ${docsMcp} Official Docs MCP Servers</text>

      <rect x="284" y="84" width="268" height="72" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="302" y="117" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="21" font-weight="800" fill="#b45309">${api.stats.totalCanonicalSdks} SDKs · ${api.stats.totalDeprecatedTraps} Traps</text>
      <text x="302" y="139" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#475569">Anti-Hallucination Guardrails</text>
    </g>

    <!-- Bottom Light CLI Bar -->
    <g transform="translate(0, 496)">
      <rect x="0" y="0" width="552" height="44" rx="10" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="16" y="27" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="14" font-weight="700" fill="#0d9488">$</text>
      <text x="34" y="27" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="13.5" font-weight="700" fill="#0f172a">npx skills add liukun2634/ai-docs-index</text>
      <text x="536" y="27" text-anchor="end" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11.5" fill="#64748b">/llms.txt · /api.json</text>
    </g>
  </g>

  <!-- Right Column: Capability Matrix & Trap Guardrail Preview -->
  <g clip-path="url(#rightWindowClip)">
    <rect x="636" y="48" width="536" height="540" rx="16" fill="#ffffff"/>
    <rect x="636" y="48" width="536" height="46" fill="#f1f5f9"/>
  </g>
  <rect x="636" y="48" width="536" height="540" rx="16" stroke="#cbd5e1" stroke-width="1.5"/>
  <line x1="636" y1="94" x2="1172" y2="94" stroke="#e2e8f0" stroke-width="1"/>
  <circle cx="660" cy="71" r="5" fill="#cbd5e1"/>
  <circle cx="678" cy="71" r="5" fill="#cbd5e1"/>
  <circle cx="696" cy="71" r="5" fill="#cbd5e1"/>
  <text x="716" y="75" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="12" font-weight="700" fill="#334155">Capability Jump Matrix · 7 Core Pillars</text>
  <rect x="1062" y="59" width="92" height="24" rx="6" fill="#f0fdfa" stroke="#99f6e4" stroke-width="1"/>
  <text x="1108" y="75" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" font-weight="700" fill="#0f766e">1-Click .md</text>

  <!-- Matrix Subheader -->
  <text x="660" y="118" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10.5" font-weight="600" fill="#64748b">ECOSYSTEM · VERIFIED RAW MARKDOWN MIRRORS &amp; ENTRYPOINTS</text>

  <!-- Ecosystem Rows -->
  ${rowsSvg}

  <!-- Anti-Hallucination Callout Strip -->
  <g transform="translate(656, 498)">
    <rect x="0" y="0" width="496" height="44" rx="10" fill="#fff1f2" stroke="#fecdd3" stroke-width="1"/>
    <text x="16" y="19" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" font-weight="700" fill="#be123c">✕ BLOCKS STALE SDK HALLUCINATIONS AUTOMATICALLY</text>
    <text x="16" y="35" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10.5" fill="#9f1239">Avoid: Assistants API · google-generativeai · MistralClient · AgentExecutor</text>
  </g>

  <!-- URL Footer inside Right Window -->
  <text x="904" y="568" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="12" font-weight="600" fill="#64748b">liukun2634.github.io/ai-docs-index</text>
</svg>
`;
}

export const generateHeroBannerSvg = buildHeroBannerSvg;

export function renderPngFromSvg(svg: string): Uint8Array {
  const resvg = new Resvg(svg, {
    background: '#f8fafc',
    fitTo: {
      mode: 'width',
      value: 1200,
    },
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'Segoe UI',
    },
  });
  return resvg.render().asPng();
}

export async function writeSocialAssets(api: ApiPayload, publicDir: string): Promise<void> {
  const bannerSvg = buildHeroBannerSvg(api, { rounded: true });
  const ogSvg = buildHeroBannerSvg(api, { rounded: false });
  const pngBytes = renderPngFromSvg(ogSvg);

  await Promise.all([
    writeFile(path.join(publicDir, 'hero-banner.svg'), bannerSvg, 'utf8'),
    writeFile(path.join(publicDir, 'og-card.png'), pngBytes),
  ]);
}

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

export function generateHeroBannerSvg(api: ApiPayload): string {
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
      catFill: '#064e3b',
      catText: '#6ee7b7',
      docs: `${docCountOf('openai', 294)} .md`,
      pillars: 'Responses API · Compaction · Agents',
    },
    {
      name: 'Anthropic',
      cat: 'Lab',
      catFill: '#064e3b',
      catText: '#6ee7b7',
      docs: `${docCountOf('anthropic', 1166)} .md`,
      pillars: 'Prompt Cache · Docs MCP · Thinking',
    },
    {
      name: 'Google Gemini',
      cat: 'Lab',
      catFill: '#064e3b',
      catText: '#6ee7b7',
      docs: `${docCountOf('google-gemini', 418)} .md`,
      pillars: 'google-genai · Interactions · MCP',
    },
    {
      name: 'Mistral AI',
      cat: 'Lab',
      catFill: '#064e3b',
      catText: '#6ee7b7',
      docs: `${docCountOf('mistral', 812)} .md`,
      pillars: 'mistralai v1+ · Agents · JSON',
    },
    {
      name: 'GitHub Copilot',
      cat: 'Harness',
      catFill: '#2e1065',
      catText: '#c4b5fd',
      docs: `${docCountOf('github-copilot', 562)} .md`,
      pillars: '.agent.md · SKILL.md · MCP Server',
    },
    {
      name: 'MCP Spec',
      cat: 'Protocol',
      catFill: '#0c4a6e',
      catText: '#7dd3fc',
      docs: `${docCountOf('mcp', 366)} .md`,
      pillars: 'Streamable HTTP · OAuth 2.1 · Tools',
    },
  ];

  const rowsSvg = previewRows
    .map((row, idx) => {
      const y = 132 + idx * 60;
      return `
    <g transform="translate(656, ${y})">
      <rect x="0" y="0" width="496" height="50" rx="10" fill="#121216" stroke="#27272a" stroke-width="1"/>
      <circle cx="18" cy="25" r="4" fill="#10b981"/>
      <text x="32" y="21" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="14" font-weight="700" fill="#f4f4f5">${xmlEsc(row.name)}</text>
      <rect x="148" y="8" width="56" height="17" rx="4" fill="${row.catFill}"/>
      <text x="176" y="20" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10" font-weight="700" fill="${row.catText}">${xmlEsc(row.cat)}</text>
      <text x="32" y="39" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" fill="#a1a1aa">${xmlEsc(row.pillars)}</text>
      <rect x="336" y="13" width="76" height="24" rx="6" fill="#052e16" stroke="#065f46" stroke-width="1"/>
      <text x="374" y="29" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" font-weight="700" fill="#34d399">${xmlEsc(row.docs)}</text>
      <rect x="420" y="13" width="64" height="24" rx="6" fill="#18181b" stroke="#3f3f46" stroke-width="1"/>
      <text x="452" y="29" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10.5" font-weight="600" fill="#e4e4e7">Copy .md</text>
    </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#18181b" stroke-width="1"/>
    </pattern>
    <radialGradient id="glowEmerald" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(240 120) rotate(35) scale(520 340)">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowSky" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(960 510) rotate(-20) scale(480 320)">
      <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#0ea5e9" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accentText" x1="0" y1="0" x2="540" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>

  <!-- Canvas Background -->
  <rect width="1200" height="630" rx="18" fill="#09090b"/>
  <rect width="1200" height="630" rx="18" fill="url(#grid)"/>
  <rect width="1200" height="630" rx="18" fill="url(#glowEmerald)"/>
  <rect width="1200" height="630" rx="18" fill="url(#glowSky)"/>
  <rect x="1" y="1" width="1198" height="628" rx="17" stroke="#27272a" stroke-width="2"/>

  <!-- Left Column: Brand + Value Prop + KPIs + CLI -->
  <g transform="translate(52, 48)">
    <!-- Live Status Pill -->
    <rect x="0" y="0" width="356" height="28" rx="14" fill="#052e16" stroke="#065f46" stroke-width="1"/>
    <circle cx="16" cy="14" r="4.5" fill="#10b981"/>
    <text x="29" y="18" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11.5" font-weight="700" fill="#6ee7b7">ZERO BACKEND · SYNCED EVERY 12H · MIT</text>

    <!-- Logo Row -->
    <g transform="translate(0, 46)">
      <rect x="0" y="0" width="44" height="44" rx="11" fill="#10b981"/>
      <text x="22" y="29" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="21" font-weight="800" fill="#052e16">&gt;_</text>
      <text x="58" y="31" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="28" font-weight="800" fill="#fafafa">ai-docs-index</text>
    </g>

    <!-- Main Headline -->
    <text x="0" y="144" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="40" font-weight="800" fill="#fafafa">Official AI &amp; Agent</text>
    <text x="0" y="192" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="40" font-weight="800" fill="#fafafa">Engineering Docs,</text>
    <text x="0" y="240" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="37" font-weight="800" fill="url(#accentText)">Indexed for Humans &amp; Agents</text>

    <!-- Subtitle -->
    <text x="0" y="276" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="15.5" fill="#a1a1aa">Cross-vendor capability jump matrix, raw .md mirrors, canonical SDKs,</text>
    <text x="0" y="299" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="15.5" fill="#a1a1aa">anti-hallucination trap cards, and portable Agent Skill.</text>

    <!-- 2x2 KPI Grid -->
    <g transform="translate(0, 322)">
      <rect x="0" y="0" width="268" height="72" rx="12" fill="#121216" stroke="#27272a" stroke-width="1"/>
      <text x="18" y="33" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="22" font-weight="800" fill="#34d399">${xmlEsc(docsCount)}+</text>
      <text x="18" y="55" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#a1a1aa">Official .md Docs Indexed</text>

      <rect x="284" y="0" width="268" height="72" rx="12" fill="#121216" stroke="#27272a" stroke-width="1"/>
      <text x="302" y="33" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="22" font-weight="800" fill="#f4f4f5">${totalProviders} Ecosystems</text>
      <text x="302" y="55" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#a1a1aa">Labs, Harnesses, MCP &amp; Frameworks</text>

      <rect x="0" y="84" width="268" height="72" rx="12" fill="#121216" stroke="#27272a" stroke-width="1"/>
      <text x="18" y="117" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="22" font-weight="800" fill="#38bdf8">${liveLlms}/${totalProviders} llms.txt</text>
      <text x="18" y="139" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#a1a1aa">+ ${docsMcp} Official Docs MCP Servers</text>

      <rect x="284" y="84" width="268" height="72" rx="12" fill="#121216" stroke="#27272a" stroke-width="1"/>
      <text x="302" y="117" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="21" font-weight="800" fill="#fbbf24">${api.stats.totalCanonicalSdks} SDKs · ${api.stats.totalDeprecatedTraps} Traps</text>
      <text x="302" y="139" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'DejaVu Sans', sans-serif" font-size="13" font-weight="600" fill="#a1a1aa">Anti-Hallucination Guardrails</text>
    </g>

    <!-- Bottom CLI Bar -->
    <g transform="translate(0, 496)">
      <rect x="0" y="0" width="552" height="44" rx="10" fill="#0c0c0f" stroke="#27272a" stroke-width="1.5"/>
      <text x="16" y="27" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="14" font-weight="700" fill="#10b981">$</text>
      <text x="34" y="27" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="13.5" font-weight="600" fill="#e4e4e7">npx skills add liukun2634/ai-docs-index</text>
      <text x="536" y="27" text-anchor="end" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11.5" fill="#71717a">/llms.txt · /api.json</text>
    </g>
  </g>

  <!-- Right Column: Capability Matrix & Trap Guardrail Preview -->
  <rect x="636" y="48" width="536" height="540" rx="16" fill="#0d0d11" stroke="#27272a" stroke-width="1.5"/>
  <!-- Window Header -->
  <rect x="636" y="48" width="536" height="46" rx="16" fill="#141419"/>
  <line x1="636" y1="94" x2="1172" y2="94" stroke="#27272a" stroke-width="1"/>
  <circle cx="660" cy="71" r="5" fill="#3f3f46"/>
  <circle cx="678" cy="71" r="5" fill="#3f3f46"/>
  <circle cx="696" cy="71" r="5" fill="#3f3f46"/>
  <text x="716" y="75" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="12" font-weight="700" fill="#d4d4d8">Capability Jump Matrix · 7 Core Pillars</text>
  <rect x="1062" y="59" width="92" height="24" rx="6" fill="#052e16" stroke="#065f46" stroke-width="1"/>
  <text x="1108" y="75" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" font-weight="700" fill="#34d399">1-Click .md</text>

  <!-- Matrix Subheader -->
  <text x="660" y="118" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10.5" fill="#71717a">ECOSYSTEM · VERIFIED RAW MARKDOWN MIRRORS &amp; ENTRYPOINTS</text>

  <!-- Ecosystem Rows -->
  ${rowsSvg}

  <!-- Anti-Hallucination Callout Strip -->
  <g transform="translate(656, 498)">
    <rect x="0" y="0" width="496" height="44" rx="10" fill="#2a0a12" stroke="#881337" stroke-width="1"/>
    <text x="16" y="19" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="11" font-weight="700" fill="#fda4af">✕ BLOCKS STALE SDK HALLUCINATIONS AUTOMATICALLY</text>
    <text x="16" y="35" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="10.5" fill="#fecdd3">Avoid: Assistants API · google-generativeai · MistralClient · AgentExecutor</text>
  </g>

  <!-- URL Footer inside Right Window -->
  <text x="904" y="568" text-anchor="middle" font-family="Consolas, 'SFMono-Regular', 'DejaVu Sans Mono', monospace" font-size="12" font-weight="600" fill="#a1a1aa">liukun2634.github.io/ai-docs-index</text>
</svg>
`;
}

export function renderPngFromSvg(svg: string): Uint8Array {
  const resvg = new Resvg(svg, {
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
  const svg = generateHeroBannerSvg(api);
  const pngBytes = renderPngFromSvg(svg);

  await Promise.all([
    writeFile(path.join(publicDir, 'hero-banner.svg'), svg, 'utf8'),
    writeFile(path.join(publicDir, 'og-card.png'), pngBytes),
  ]);
}

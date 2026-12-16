# Contributing to `ai-docs-index`

Thank you for helping keep official AI & Agent engineering documentation accurate for both developers and coding agents!

There are two fast ways to contribute:

1. **No-code (2 minutes):** [Open a **Submit an AI / Agent Ecosystem** issue](../../issues/new?template=add-provider.yml) or [report a stale doc / deprecated SDK](../../issues/new?template=report-stale-doc.yml).
2. **1-File YAML Pull Request:** Add or update `providers/<id>.yaml` directly.

---

## Adding or Updating `providers/<id>.yaml`

Every ecosystem is defined by a single declarative YAML file in [`providers/`](./providers). No frontend TypeScript edits are needed.

### Required Fields

1. **Metadata:** `id` (kebab-case matching filename), `name`, `category` (`model_lab` | `agent_harness` | `protocol` | `framework`), `order`, `tagline`, `docsHomeUrl`.
2. **Optional Live Sync Endpoints:**
   - `llmsTxt`: `{ url, extraUrls?, expectedDomains }` — only include if the URL returns HTTP 200 Markdown/text on an official vendor domain (`expectedDomains` protects against hijacked or mismatched redirects).
   - `docsMcpServer`: `{ url, transport, installHint? }` — official vendor-hosted Docs MCP server.
3. **`canonicalSdks` (at least 1):** Official current SDKs/CLIs with `language`, `packageName`, `installCmd`, optional GitHub `repo` (`owner/name`) + `releaseTagPrefix` (for monorepos), `docsUrl`, and `preferredApi`.
4. **`deprecatedTraps` (at least 1):** Retired packages, pre-v1 classes, or legacy endpoints that LLMs commonly hallucinate (`legacyTarget`, `replacement`, `reason`, `severity`: `critical` | `warning`, optional `migrationUrl`).
5. **`capabilities` (all 7 keys required):**
   - `prompt_caching`
   - `tool_calling`
   - `structured_outputs`
   - `agents_subagents`
   - `compaction_context`
   - `mcp`
   - `evals`
   Each entry specifies `{ status: 'supported' | 'beta' | 'via_integration' | 'n/a', label, humanUrl?, mdUrl? }`. Only populate `mdUrl` when the raw Markdown URL is verified reachable (HTTP 200).

---

## Local Validation Workflow

```bash
npm install
npm run sync          # Fetches llms.txt + SDK releases, regenerates public/api.json, llms.txt & social cards
npm test              # Validates all YAML schemas, capability keys, parsers, and UI renderers
npm run build:pages   # Verifies strict TypeScript compilation and static Vite production bundle
```

Once `npm test` and `npm run build:pages` pass cleanly, open your Pull Request!

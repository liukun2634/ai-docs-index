# `>_` ai-docs-index

> **`models.dev` for Official AI & Agent Engineering Documentation.**  
> Zero-backend directory, cross-vendor capability jump matrix, 12-hour `llms.txt` diff tracker, anti-hallucination SDK cards, and portable Agent Skill.

[![Sync AI Docs Index](https://github.com/liukun2634/ai-docs-index/actions/workflows/sync.yml/badge.svg)](https://github.com/liukun2634/ai-docs-index/actions/workflows/sync.yml)
[![Deploy GitHub Pages](https://github.com/liukun2634/ai-docs-index/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/liukun2634/ai-docs-index/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Zero Backend](https://img.shields.io/badge/Architecture-Zero_Backend_Static-0ea5e9.svg)](#architecture)
[![Submit a Provider](https://img.shields.io/badge/%2B_Submit_Provider-2_min_Issue_Form-8b5cf6.svg)](https://github.com/liukun2634/ai-docs-index/issues/new?template=add-provider.yml)

<p align="center">
  <a href="https://liukun2634.github.io/ai-docs-index/">
    <img src="./public/hero-banner.svg" alt="ai-docs-index — Official AI & Agent Engineering Docs, Indexed for Humans & Coding Agents" width="100%" />
  </a>
</p>

**Live Web Hub:** [`https://liukun2634.github.io/ai-docs-index/`](https://liukun2634.github.io/ai-docs-index/)  
**Machine Endpoints:** [`llms.txt`](https://liukun2634.github.io/ai-docs-index/llms.txt) · [`api.json`](https://liukun2634.github.io/ai-docs-index/api.json) · [`changes.json`](https://liukun2634.github.io/ai-docs-index/changes.json) · [`feed.xml` (Atom/RSS)](https://liukun2634.github.io/ai-docs-index/feed.xml)

---

## Why `ai-docs-index`?

AI labs and agent frameworks ship breaking API & SDK evolutions faster than model training cutoffs can keep up:

1. **Coding agents hallucinate deprecated SDKs daily** — importing `google-generativeai` instead of `google-genai` (`client.interactions`), OpenAI's retired `Assistants API` instead of the `Responses API`, Mistral's removed `MistralClient`, PydanticAI's old `result_type`/`result.data`, or `langchain`'s legacy `AgentExecutor` instead of `LangGraph`.
2. **Official raw `.md` mirrors & `llms.txt` indexes are scattered across 16+ domains** — `developers.openai.com`, `platform.claude.com`, `aistudio.google.com`, `docs.mistral.ai`, `modelcontextprotocol.io`, `code.claude.com`, `docs.github.com`, `code.visualstudio.com`, `ai-sdk.dev`, `pydantic.dev`, and `developers.cloudflare.com`.
3. **Engineering changes happen silently** — server-side compaction guides, prompt cache diagnostics, and Docs MCP endpoints appear inside `llms.txt` weeks before blog posts.

`ai-docs-index` solves all three in a **100% static, zero-backend repository**:
- **5,700+ Official `.md` Pages Indexed Across 16 Ecosystems:** Deterministically synced every 12 hours via GitHub Actions with automatic GitHub Pages deployment.
- **Dogfooded `/llms.txt` + Static `api.json`:** Feed `https://liukun2634.github.io/ai-docs-index/llms.txt` straight to any LLM or coding agent.
- **Cross-Vendor Capability Jump Matrix:** 1-click jump to human docs *or* 1-click copy of the raw `.md` URL across `Prompt Caching`, `Tool Calling`, `Structured Outputs`, `Agents / Subagents`, `Compaction / Context`, `MCP`, and `Evals`.
- **Canonical SDK vs. Deprecated-Trap Cards:** Instant reference for both humans and coding agents, enriched with live GitHub SDK release tags.
- **Portable Agent Skill (`SKILL.md`):** Drop into Claude Code, GitHub Copilot, Cursor, or OpenAI Codex in one command.

---

## Quick Start

### 1. Install the Agent Skill (Claude Code / Copilot / Cursor / Codex)

```bash
npx skills add liukun2634/ai-docs-index
```

Or install directly with `curl`:

```bash
mkdir -p ~/.claude/skills/ai-docs-index && \
  curl -fsSL https://raw.githubusercontent.com/liukun2634/ai-docs-index/main/skills/ai-docs-index/SKILL.md \
  -o ~/.claude/skills/ai-docs-index/SKILL.md
```

### 2. Zero-Install Drop-in for `AGENTS.md` / `CLAUDE.md`

Paste these 4 lines into any repository's `AGENTS.md`, `CLAUDE.md`, or `.github/copilot-instructions.md` — no CLI install required:

```markdown
## Official AI & Agent Docs Guardrail (ai-docs-index)
- Never guess LLM/Agent SDK imports from pretraining memory (avoid `google-generativeai`, OpenAI `Assistants API`, pre-v1 `MistralClient`, legacy MCP `/sse`, or `langchain` `AgentExecutor`).
- Fetch live official `.md` mirrors, canonical SDKs & Docs MCP endpoints from: https://liukun2634.github.io/ai-docs-index/llms.txt
- Machine-readable catalog (`5,700+` official `.md` docs): https://liukun2634.github.io/ai-docs-index/api.json
```

### 3. Query `/llms.txt` or the Static JSON API from Terminal or Scripts

```bash
# Read the dogfooded llms.txt directory directly
curl -fsSL https://liukun2634.github.io/ai-docs-index/llms.txt

# View index coverage & 7d/30d release velocity
curl -fsSL https://liukun2634.github.io/ai-docs-index/api.json | jq '.stats'

# Search all 5,700+ official .md URLs by topic (e.g., "compaction" or "prompt-caching")
curl -fsSL https://liukun2634.github.io/ai-docs-index/api.json \
  | jq '[.providers[].docs[] | select(.title | test("compaction"; "i")) | {title, mdUrl}]'
```

---

## Official `llms.txt`, Docs MCP & Canonical SDK Cheat Sheet (16 Ecosystems)

| Ecosystem | Official `llms.txt` | Official Docs MCP | Canonical SDKs | Avoid (Deprecated Traps) |
|---|---|---|---|---|
| **OpenAI** | [`developers.openai.com/llms.txt`](https://developers.openai.com/llms.txt) | — | `openai` (`Responses API`), `openai-agents` | `Assistants API`, `ChatCompletion.create` |
| **Anthropic** | [`platform.claude.com/docs/llms.txt`](https://platform.claude.com/docs/llms.txt) | `https://platform.claude.com/docs/mcp` | `anthropic`, `@anthropic-ai/sdk` | `docs.anthropic.com` scrapers, `/v1/complete` |
| **Google Gemini** | [`aistudio.google.com/llms.txt`](https://aistudio.google.com/llms.txt) | `https://gemini-api-docs-mcp.dev` | `google-genai`, `@google/genai` (`client.interactions`) | `google-generativeai`, `@google/generative-ai` |
| **DeepSeek** | Curated specs (`api-docs.deepseek.com`) | — | `openai` / `anthropic` compatible endpoints | Echoing `reasoning_content` in `messages[]` |
| **Qwen** | Curated specs (`qwen.readthedocs.io`) | — | `openai` (DashScope), `qwen-agent` | Retaining `<think>` blocks in multi-turn history |
| **xAI (Grok)** | [`docs.x.ai/llms.txt`](https://docs.x.ai/llms.txt) | `https://docs.grok.com/mcp` | `xai-sdk`, `@ai-sdk/xai` | Legacy `live_search` param |
| **Mistral AI** | [`docs.mistral.ai/llms.txt`](https://docs.mistral.ai/llms.txt) | — | `mistralai`, `@mistralai/mistralai` | Pre-v1 `MistralClient`, `ChatMessage` |
| **MCP** | [`modelcontextprotocol.io/llms.txt`](https://modelcontextprotocol.io/llms.txt) | — | `@modelcontextprotocol/sdk`, `mcp` (`FastMCP`) | Legacy 2024-11-05 `/sse` dual-endpoint transport |
| **Claude Code** | [`code.claude.com/docs/llms.txt`](https://code.claude.com/docs/llms.txt) | — | `@anthropic-ai/claude-code`, `@anthropic-ai/claude-agent-sdk` | Monolithic `CLAUDE.md` instead of `SKILL.md` |
| **OpenAI Codex** | [`developers.openai.com/codex/llms.txt`](https://developers.openai.com/codex/llms.txt) | — | `@openai/codex`, `@openai/codex-sdk` | Deprecated `custom-prompts.md` |
| **GitHub Copilot** | [`docs.github.com/llms.txt`](https://docs.github.com/llms.txt) + [`code.visualstudio.com/llms.txt`](https://code.visualstudio.com/llms.txt) | — | `@github/copilot`, `github/github-mcp-server`, `.agent.md` | Retired App-based Copilot Extensions; skipping `copilot-setup-steps.yml` |
| **Cursor** | Curated specs (`cursor.com/docs`) | — | `.cursor/rules/*.mdc` + `.cursor/mcp.json` | Monolithic root `.cursorrules` |
| **Vercel AI SDK** | [`ai-sdk.dev/llms.txt`](https://ai-sdk.dev/llms.txt) | — | `ai` (`generateText`, `streamText`, `ToolLoopAgent`) | Legacy `OpenAIStream`, `StreamingTextResponse` |
| **LangGraph** | [`langchain-ai.github.io/langgraph/llms.txt`](https://langchain-ai.github.io/langgraph/llms.txt) | — | `langgraph`, `@langchain/langgraph` | Legacy `langchain` `AgentExecutor` |
| **PydanticAI** | [`ai.pydantic.dev/llms.txt`](https://ai.pydantic.dev/llms.txt) | — | `pydantic-ai`, `pydantic-evals` | Legacy `result_type=` & `result.data` (`output_type` / `result.output`) |
| **Cloudflare Agents** | [`developers.cloudflare.com/agents/llms.txt`](https://developers.cloudflare.com/agents/llms.txt) | `https://docs.mcp.cloudflare.com/mcp` | `agents` (`Agent` Durable Object, `McpAgent`, Code Mode) | Ephemeral Worker globals instead of Durable Object `this.sql` |

---

## Architecture

No backend servers, no databases, and no paid API keys:

```mermaid
flowchart LR
  A[providers/*.yaml\n16 Curated Ecosystems] --> C[scripts/sync.ts\n12h GitHub Action]
  B[Live Official llms.txt\n+ GitHub Releases Atom] --> C
  C --> D[snapshots/*.json\nNormalized Git State]
  D --> C
  C --> E[public/llms.txt + api.json\nchanges.json + feed.xml]
  E --> F[Vite + Tailwind Static Hub\nGitHub Pages + Agent Skill]
```

- **Resilient Sync:** Redirect-domain validation prevents hijacked/mismatched `llms.txt` redirects from polluting provider snapshots, and transient upstream outages preserve the prior snapshot without generating false removal churn.

---

## Contributing a Provider

[![Submit a Provider in 2 Minutes](https://img.shields.io/badge/Submit_a_Provider_in_2_Minutes-GitHub_Issue_Form-10b981?style=for-the-badge)](https://github.com/liukun2634/ai-docs-index/issues/new?template=add-provider.yml)
[![Report Stale Doc or SDK Trap](https://img.shields.io/badge/Report_Stale_Doc_%2F_Trap-Maintenance-f59e0b?style=for-the-badge)](https://github.com/liukun2634/ai-docs-index/issues/new?template=report-stale-doc.yml)

Adding or updating a provider requires **only a 1-file YAML pull request** in [`providers/`](./providers) (see [`CONTRIBUTING.md`](./CONTRIBUTING.md)):

1. Copy an existing file such as [`providers/openai.yaml`](./providers/openai.yaml).
2. Fill in `canonicalSdks`, `deprecatedTraps`, `llmsTxt` (optional), `docsMcpServer` (optional), and the 7 `capabilities` entries (`prompt_caching`, `tool_calling`, `structured_outputs`, `agents_subagents`, `compaction_context`, `mcp`, `evals`).
3. Validate locally:

```bash
npm install
npm run sync
npm test
npm run build:pages
```

---

## Local Development

```bash
npm install              # Install dependencies
npm run sync             # Fetch live llms.txt indexes, SDK releases & regenerate social cards
npm run generate-assets  # Regenerate public/hero-banner.svg and public/og-card.png (1200x630)
npm test                 # Run Vitest unit & YAML schema validation suite
npm run dev              # Start local Vite dev server
npm run build:pages      # Type-check & build static bundle for /ai-docs-index/
```

---

## Star & Share

If `ai-docs-index` saves you or your coding agent from deprecated SDK rabbit holes:
- **Star this repository** on [GitHub](https://github.com/liukun2634/ai-docs-index) so more engineers and agent builders can find it.
- Use **Share View** or **Copy Markdown** on the [live capability matrix](https://liukun2634.github.io/ai-docs-index/#matrix) to embed verified official `.md` tables in RFCs, issues, and PR reviews.

## License

[MIT](./LICENSE) © Kun Liu

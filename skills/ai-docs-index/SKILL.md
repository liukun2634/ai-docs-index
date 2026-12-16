---
name: ai-docs-index
description: Look up live official AI & Agent engineering documentation (.md mirrors, llms.txt indexes, Docs MCP servers), canonical SDK packages, and deprecated API traps to avoid across 16 ecosystems (OpenAI, Anthropic, Google Gemini, DeepSeek, Qwen, xAI, Mistral AI, MCP, Claude Code, OpenAI Codex, GitHub Copilot, Cursor, Vercel AI SDK, LangGraph, PydanticAI, and Cloudflare Agents). Invoke whenever writing, reviewing, or migrating LLM API, SDK, MCP, or agent code.
---

# AI Docs Index — Official Docs & Anti-Hallucination Skill

Before writing or reviewing code that calls an AI model API, Agent SDK, or Model Context Protocol (MCP) SDK, **never rely on pretraining memory for package names or endpoint signatures**. Verify against the canonical packages, deprecated-trap guardrails, and live `.md` documentation mirrors below.

## 1. Critical Deprecated-Package & API Traps (Never Generate These)

| Ecosystem | NEVER Generate (Deprecated / Retired) | ALWAYS Use Instead (Canonical) |
|---|---|---|
| **Google Gemini** | `google-generativeai` (Python), `@google/generative-ai` (JS), defaulting new agent loops to legacy `generateContent` | `google-genai` (Python) or `@google/genai` (TS) with **Interactions API** (`client.interactions.create(...)`) |
| **OpenAI** | `Assistants API` (`client.beta.threads`), `openai.ChatCompletion.create`, legacy `functions` param, retired Agent Builder | `openai` SDK **Responses API** (`client.responses.create(...)`) or `openai-agents` SDK + server-side compaction |
| **Anthropic** | `docs.anthropic.com` dead URLs, `/v1/complete`, stripping signed `thinking` blocks manually | `anthropic` / `@anthropic-ai/sdk` **Messages API** (`client.messages.create`), native threshold/background compaction, `platform.claude.com/docs/en/*.md` |
| **Mistral AI** | Pre-v1 `from mistralai.client import MistralClient` / `ChatMessage` | `mistralai >= 1.0` (`from mistralai import Mistral` -> `client.chat.complete(...)`) or `@mistralai/mistralai` |
| **MCP** | Legacy 2024-11-05 dual-endpoint HTTP+SSE (`/sse` + `/messages`) for new servers | **Streamable HTTP** (`StreamableHTTPServerTransport`) or `stdio` (`@modelcontextprotocol/sdk` / `mcp` FastMCP) + OAuth 2.1 |
| **Vercel AI SDK** | `OpenAIStream`, `StreamingTextResponse`, `experimental_StreamData` | `ai` (`generateText`, `streamText(...).toUIMessageStreamResponse()`, `Output.object({ schema })`, `ToolLoopAgent`) |
| **LangGraph** | Legacy `langchain` `AgentExecutor` / `initialize_agent` chains | `langgraph` / `@langchain/langgraph` (`StateGraph` or `@entrypoint` Functional API + Checkpointers) |
| **PydanticAI** | Legacy `Agent(..., result_type=...)` and `result.data` | `pydantic-ai` (`Agent(..., output_type=...)` and `result.output`) + `pydantic-evals` |
| **Cloudflare Agents** | Module-global state in ephemeral stateless Worker isolates | `agents` SDK `Agent` Durable Objects (`this.setState`, `this.sql`) + `McpAgent` + Code Mode |
| **DeepSeek** | Echoing `reasoning_content` back into `messages[]` on subsequent turns | Strip `reasoning_content` from prior assistant turns; use `https://api.deepseek.com` or `/anthropic` compatibility |
| **Claude Code** | Packing every task playbook into monolithic root `CLAUDE.md` | Modular `.claude/skills/<name>/SKILL.md` and isolated `.claude/agents/*.md` subagents |
| **OpenAI Codex** | Deprecated `custom-prompts.md` | Portable `SKILL.md` skills + `AGENTS.md` + `config.toml` sandbox rules |
| **GitHub Copilot** | Retired GitHub App-based Copilot Extensions; skipping `copilot-setup-steps.yml` | MCP servers + `.github/agents/*.agent.md` + `.github/skills/*/SKILL.md` + `.github/workflows/copilot-setup-steps.yml` |
| **Cursor** | Monolithic root `.cursorrules` | Path-scoped `.cursor/rules/*.mdc` rules or `AGENTS.md` + `.cursor/mcp.json` |

---

## 2. Direct Official `llms.txt`, Raw `.md` Mirrors & Docs MCP Servers

Fetch raw Markdown pages directly (faster, 10x fewer tokens than HTML scraping):

### OpenAI
- **Index:** `https://developers.openai.com/llms.txt` and `https://developers.openai.com/api/docs/llms.txt`
- **Key `.md` Guides:**
  - Quickstart (Responses API): `https://developers.openai.com/api/docs/quickstart.md`
  - Function Calling: `https://developers.openai.com/api/docs/guides/function-calling.md`
  - Structured Outputs: `https://developers.openai.com/api/docs/guides/structured-outputs.md`
  - Prompt Caching: `https://developers.openai.com/api/docs/guides/prompt-caching.md`
  - Compaction: `https://developers.openai.com/api/docs/guides/compaction.md`
  - Agents & SDK: `https://developers.openai.com/api/docs/guides/agents.md`
  - Remote MCP & Connectors: `https://developers.openai.com/api/docs/guides/tools-connectors-mcp.md`
  - Agent Evals & Trace Grading: `https://developers.openai.com/api/docs/guides/agent-evals.md`

### Anthropic & Claude Code
- **Platform Index:** `https://platform.claude.com/docs/llms.txt`
- **Claude Code Index:** `https://code.claude.com/docs/llms.txt`
- **Official Docs MCP Server:** `https://platform.claude.com/docs/mcp` (Streamable HTTP)
- **Live SDK Versions JSON:** `https://platform.claude.com/docs/sdk-versions.json`
- **Key `.md` Guides:**
  - Home: `https://platform.claude.com/docs/en/home.md`
  - Prompt Caching: `https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md`
  - Tool Use: `https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview.md`
  - Structured Outputs: `https://platform.claude.com/docs/en/build-with-claude/structured-outputs.md`
  - Threshold Compaction: `https://platform.claude.com/docs/en/build-with-claude/compaction-threshold.md`
  - Claude Code Subagents: `https://code.claude.com/docs/en/sub-agents.md`
  - Claude Code Caching & `/compact`: `https://code.claude.com/docs/en/prompt-caching.md`

### Google Gemini
- **Index:** `https://aistudio.google.com/llms.txt`
- **Official Docs MCP Server:** `https://gemini-api-docs-mcp.dev`
- **Key `.md` Guides:**
  - Get Started (Interactions API): `https://aistudio.google.com/docs/get-started.md`
  - Coding Agent Setup: `https://aistudio.google.com/docs/coding-agents.md`
  - Context Caching: `https://aistudio.google.com/docs/caching.md`
  - Function Calling: `https://aistudio.google.com/docs/function-calling.md`
  - Structured Outputs: `https://aistudio.google.com/docs/structured-output.md`
  - Dynamic Tool Retrieval: `https://aistudio.google.com/docs/tool-retrieval.md`

### Model Context Protocol (MCP)
- **Index:** `https://modelcontextprotocol.io/llms.txt`
- **Key `.md` Guides:**
  - Architecture: `https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture.md`
  - Transports Spec: `https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/index.md`
  - OAuth 2.1 Auth: `https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/authorization.md`
  - Client Best Practices: `https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices.md`

### xAI (Grok), Mistral AI, OpenAI Codex & GitHub Copilot
- **xAI Index:** `https://docs.x.ai/llms.txt` (`https://docs.grok.com/llms.txt`) · Docs MCP: `https://docs.grok.com/mcp`
- **Mistral AI Index:** `https://docs.mistral.ai/llms.txt` (raw Markdown pages at `https://docs.mistral.ai/llms/<path>/llms.txt`, e.g. `https://docs.mistral.ai/llms/studio/agents/llms.txt`)
- **Codex Index:** `https://developers.openai.com/codex/llms.txt` (`AGENTS.md`: `https://learn.chatgpt.com/docs/agent-configuration/agents-md.md`, Subagents: `https://learn.chatgpt.com/docs/agent-configuration/subagents.md`)
- **GitHub Copilot Indexes:** `https://docs.github.com/llms.txt` + `https://code.visualstudio.com/llms.txt` (VS Code Subagents: `https://code.visualstudio.com/docs/agents/run/subagents.md`, Context Engineering: `https://code.visualstudio.com/docs/agents/guides/context-engineering-guide.md`)

### Vercel AI SDK, LangGraph, PydanticAI & Cloudflare Agents
- **Vercel AI SDK Index:** `https://ai-sdk.dev/llms.txt` (Agents: `https://ai-sdk.dev/docs/agents/overview.md`, Tools: `https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling.md`, MCP: `https://ai-sdk.dev/docs/ai-sdk-core/mcp-tools.md`)
- **LangGraph Index:** `https://langchain-ai.github.io/langgraph/llms.txt` (Workflows & Agents: `https://docs.langchain.com/oss/python/langgraph/workflows-agents.md`, Subgraphs: `https://docs.langchain.com/oss/python/langgraph/use-subgraphs.md`)
- **PydanticAI Index:** `https://ai.pydantic.dev/llms.txt` (Output: `https://pydantic.dev/docs/ai/core-concepts/output/index.md`, Compaction: `https://pydantic.dev/docs/ai/capabilities/compaction/index.md`, Evals: `https://pydantic.dev/docs/ai/evals/evals/index.md`)
- **Cloudflare Agents Index:** `https://developers.cloudflare.com/agents/llms.txt` · Docs MCP: `https://docs.mcp.cloudflare.com/mcp` (Code Mode: `https://developers.cloudflare.com/agents/tools/codemode/index.md`, State: `https://developers.cloudflare.com/agents/runtime/capabilities/state/index.md`)

---

## 3. Querying the Live `ai-docs-index` `/llms.txt` & Static JSON Feeds

When searching for a specific topic, latest SDK version tag, or newly published doc across all 16 providers, fetch `/llms.txt` or query the static JSON endpoints directly:

```bash
# Fetch the full self-hosted llms.txt directory
curl -fsSL https://liukun2634.github.io/ai-docs-index/llms.txt

# Inspect summary stats & latest SDK versions per provider
curl -fsSL https://liukun2634.github.io/ai-docs-index/api.json | jq '.providers[] | {id, latestSdks: [.canonicalSdks[] | {pkg: .packageName, ver: .latestVersion}]}'

# Search all 5,700+ indexed official .md URLs by keyword (e.g. "compaction")
curl -fsSL https://liukun2634.github.io/ai-docs-index/api.json | jq '[.providers[].docs[] | select((.title + " " + (.description // "")) | test("compaction"; "i")) | {title, mdUrl, url}][:10]'

# Check recent 7d/30d doc diffs & SDK releases
curl -fsSL https://liukun2634.github.io/ai-docs-index/changes.json | jq '.events[:15]'
```

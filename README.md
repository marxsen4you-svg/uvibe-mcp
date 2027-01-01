# uvibe-mcp

<a href="https://glama.ai/mcp/servers/marxsen4you-svg/uvibe-mcp"><img width="380" height="200" src="https://glama.ai/mcp/servers/marxsen4you-svg/uvibe-mcp/badge" alt="Uvibe MCP server" /></a>

Local, read-only [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server for **[Uvibe](https://uvibe.dev)** — a free, source-available design system for AI coding agents.

Uvibe gives your coding agent real, working React 19 components, interactive code-drawn materials, and a written design standard so it stops guessing spacing, typography, and focus states:

- **17 React components**, **1 block** (Motion Mixer), and **1 screen** (Motion Studio) — plain TypeScript and CSS, no extra dependencies
- **29 interactive Living surface materials** (Ferrofluid, Reeded glass, Liquid chrome, and more) and **8 themes** — try them live at [uvibe.dev/playground](https://uvibe.dev/playground)
- **Written design standard** ([uvibe.dev/standard](https://uvibe.dev/standard)) — one spacing scale, one type scale, grid/breakpoints, touch targets, contrast, and focus rules

## How it works

`uvibe-mcp` runs locally on your machine over stdio using **Node 20+**.

- **Read-only:** answers entirely from the component registry and design rules packed inside `bin/uvibe-mcp.mjs`.
- **Private & offline by default:** opens none of your files and requires no account. It stays offline unless a Pro kit is requested with `UVIBE_KEY` set, in which case it checks that key with `https://uvibe.dev`.

## Tools

The server exposes 6 read-only tools:

| Tool | What it does |
| --- | --- |
| `search_library` | Finds components, blocks, and screens by what they are for (or lists all items with no query) |
| `get_item` | Returns props, accessibility notes, usage guidance, and (when requested) full source files |
| `get_install` | Returns install steps and the files they write (including `npx shadcn@latest add` when `UVIBE_SITE` is set) |
| `get_design_rules` | Returns the Uvibe design standard, what to avoid, and a review checklist |
| `review_css` | Checks CSS written by your agent line by line against the design rules and suggests exact fixes |
| `get_example` | Returns a finished Motion Mixer example in a chosen motion preset and theme |

## Setup

### Requirements

- Node.js 20 or newer (`node --version`)

### Option 1: Run from this repository (available now)

Clone this repository:

```bash
git clone https://github.com/marxsen4you-svg/uvibe-mcp.git
```

#### Claude Code *(tested end to end)*

Run this in your project directory, replacing `/full/path/to/uvibe-mcp` with the absolute path to your clone:

```bash
claude mcp add uvibe --env UVIBE_SITE=https://uvibe.dev -- node "/full/path/to/uvibe-mcp/bin/uvibe-mcp.mjs"
```

Verify it with `/mcp` inside Claude Code (or `claude mcp list` in your terminal). To remove it:

```bash
claude mcp remove uvibe
```

#### Cursor *(based on Cursor's MCP docs — not yet tested end to end)*

Add to `.cursor/mcp.json` in your project (or `~/.cursor/mcp.json` globally):

```json
{
  "mcpServers": {
    "uvibe": {
      "command": "node",
      "args": ["/full/path/to/uvibe-mcp/bin/uvibe-mcp.mjs"],
      "env": {
        "UVIBE_SITE": "https://uvibe.dev"
      }
    }
  }
}
```

#### Codex *(based on Codex's MCP docs — not yet tested end to end)*

Add to `~/.codex/config.toml`:

```toml
[mcp_servers.uvibe]
command = "node"
args = ["/full/path/to/uvibe-mcp/bin/uvibe-mcp.mjs"]

[mcp_servers.uvibe.env]
UVIBE_SITE = "https://uvibe.dev"
```

### Option 2: Run with `npx` (npm)

Run `uvibe-mcp` directly from npm without cloning:

```bash
npx -y uvibe-mcp
```

MCP client configuration (Cline, Cursor, Claude Code, and other stdio MCP clients):

```json
{
  "mcpServers": {
    "uvibe": {
      "command": "npx",
      "args": ["-y", "uvibe-mcp"],
      "env": {
        "UVIBE_SITE": "https://uvibe.dev"
      }
    }
  }
}
```

### About `UVIBE_SITE`

Setting `UVIBE_SITE=https://uvibe.dev` lets `get_install` return ready-to-run registry commands such as:

```bash
npx shadcn@latest add https://uvibe.dev/r/dial.json
```

Without `UVIBE_SITE`, `get_install` omits the CLI command and your agent can still write the component source files directly from `get_item`.

### About `UVIBE_KEY`

The 17 React components are free to copy. Motion Mixer and Motion Studio are Pro kits: `get_item` with `source: true` returns their source only when `UVIBE_KEY` is set to a verified key. Without one, the server tells the agent that the kit is Pro and points to plans at [https://uvibe.dev/pricing](https://uvibe.dev/pricing).

Pass the key in the MCP client `env`, for example `"UVIBE_KEY": "uvibe_live_..."` beside `UVIBE_SITE`.

## Prompts to try

Once connected, ask your coding agent:

- *"Use the uvibe tools. Find a control for choosing an angle, read the design rules, install it, and show it on a page."*
- *"Use the uvibe tools. Build a settings page with a switch, a stepper, and a segmented control. Follow the design rules."*
- *"Read the uvibe design rules, run review_css on this page's styles, and fix what it finds."*

## Repository layout & source transparency

- `bin/uvibe-mcp.mjs` — Self-contained Node ESM bundle generated from the [uvibe.dev](https://uvibe.dev) component registry and public source files.
- `src/server.ts` and `src/sources.d.ts` — The MCP server entry point and virtual module type declaration from the Uvibe codebase, included here for source transparency.
- `LICENSE` — MIT License for the Uvibe MCP server and bundled Uvibe component sources.
- `THIRD-PARTY-NOTICES.txt` — Licenses for third-party packages bundled into `bin/uvibe-mcp.mjs` (including `@modelcontextprotocol/server`, `zod`, and dependencies).
- `FONT-NOTICES.txt` — Font license notices referenced by the Uvibe design system.

## Glama listing

uvibe-mcp is listed on Glama: [glama.ai/mcp/servers/marxsen4you-svg/uvibe-mcp](https://glama.ai/mcp/servers/marxsen4you-svg/uvibe-mcp). On the listing you can browse the server's tools and check its quality score, and test the server online using [MCP Inspector](https://glama.ai/mcp/inspector).

## Links

- Website: [https://uvibe.dev](https://uvibe.dev)
- MCP docs & recorded demos: [https://uvibe.dev/mcp](https://uvibe.dev/mcp)
- Interactive playground: [https://uvibe.dev/playground](https://uvibe.dev/playground)
- Design standard: [https://uvibe.dev/standard](https://uvibe.dev/standard)

## License

MIT License — Copyright (c) 2026 Aaron Marxsen. See [LICENSE](LICENSE), [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt), and [FONT-NOTICES.txt](FONT-NOTICES.txt).

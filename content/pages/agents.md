# Use these docs from your agent

A coding agent can search and read these pages while it works. There is nothing to sign in to.

## Connect over MCP

The server is at `https://docs.rattlefoundation.org/mcp`. It speaks MCP over streamable HTTP, keeps no session and only reads.

### Claude Code

Run this in a terminal:

```sh
claude mcp add --transport http rattle-docs https://docs.rattlefoundation.org/mcp
```

Add `--scope user` to have it in every project. Then type `/mcp` in Claude Code to see that it is connected.

### Cursor

Put this in `.cursor/mcp.json` in your project, or in `~/.cursor/mcp.json` for every project:

```json
{
  "mcpServers": {
    "rattle-docs": {
      "url": "https://docs.rattlefoundation.org/mcp"
    }
  }
}
```

### VS Code

Put this in `.vscode/mcp.json` in your project:

```json
{
  "servers": {
    "rattle-docs": {
      "type": "http",
      "url": "https://docs.rattlefoundation.org/mcp"
    }
  }
}
```

## Tools

| Tool | Input | What it returns |
| --- | --- | --- |
| `list_pages` | none | Every page with its address and one line about it |
| `search` | `query`, up to 200 characters; `limit`, 1 to 10 | The sections that match best, each with its page |
| `get_page` | `page`, such as `language/loops`; `section`, optional | The page or one of its sections as Markdown |

## Read the pages as Markdown

- Every page has a Markdown version: add `.md` to its address, as in `/docs/language/loops.md`.
- [`/llms.txt`](https://docs.rattlefoundation.org/llms.txt) lists all pages.
- [`/llms-full.txt`](https://docs.rattlefoundation.org/llms-full.txt) holds all of them in one file.
- The button `Copy as Markdown` at the top of a page copies that page.

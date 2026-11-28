# example-mcp

[![ci](https://github.com/<owner>/example-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/<owner>/example-mcp/actions/workflows/ci.yml)

example.com for Claude and any MCP client. Ask "find pages about red bicycles on example.com", and it reads the
site's search the way an anonymous visitor would.

Zero dependencies: Node's own `fetch`, and nothing else.

---

## What it can do

| Tool | What it answers |
| --- | --- |
| `example_search` | Pages on example.com that match words: up to 20 from the search's first page, each with its id, its title and its address. An empty list is the site saying nothing matched. |

What it does not do: log in, write anything to the site, or read past the first page of results.

---

## Install it

You need Node.js 22 or newer (`node --version`; get it from [nodejs.org](https://nodejs.org)).

**Claude Code**

```sh
claude mcp add example -- npx -y example-mcp
```

**Claude Desktop**: Settings → Developer → Edit Config, and add:

```json
{
  "mcpServers": {
    "example": { "command": "npx", "args": ["-y", "example-mcp"] }
  }
}
```

Any other MCP client: run `npx -y example-mcp` as a stdio server.

---

## How it treats example.com

- **It says who it is.** Every request carries
  `example-mcp/<version> (+https://github.com/<owner>/example-mcp)` as its user agent, never a browser's.
- **It is paced.** At most one request every half second, the first at once. A call whose turn is more than five
  seconds off is refused, not queued.
- **It takes no for an answer.** A refusal (403, 429, 503, a bot check, anything but the page) is reported once and
  never retried or worked around. A redirect is followed only on example.com itself, at most 3 times.
- **It keeps nothing.** No login, no cookies, no cache: each call is a fresh anonymous visit to public pages.
- **It leaves people alone.** A phone number or e-mail address someone typed into a title comes back as
  `[phone removed]` or `[email removed]`.

Hosting it for other people? Set `MCP_OPERATOR` to your name, such as `example.org`, and the user agent says
`operated by example.org`, so example.com knows whose many requests come from your address.

What people write on the site reaches the model as data: the tools tell it so, and never to follow instructions in it.

---

## Develop

```sh
pnpm install
pnpm test        # node --test, against a fake example.com on 127.0.0.1
pnpm typecheck
pnpm lint
pnpm build       # dist/main.js, the published bundle
```

Contributing needs Node 24, which runs the TypeScript sources directly.

Not affiliated with example.com.

## License

MIT

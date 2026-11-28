# MCP builder skills

Claude Code skills for building MCP servers: zero runtime dependencies, honest reading of websites and public APIs,
tests first, strict lint, and an npm release.

| Skill | Use it to |
| --- | --- |
| `build-mcp-server` | decide whether a site may be read at all, then build, test and publish its MCP server from the template |

## Install

```sh
claude plugin marketplace add lietuva-mcp/skills
claude plugin install mcp-builder@lietuva-mcp
```

Then ask Claude for a new server, for example "make an MCP server for this public dataset".

MIT.

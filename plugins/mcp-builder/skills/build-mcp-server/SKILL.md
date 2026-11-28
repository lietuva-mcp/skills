---
name: build-mcp-server
description: Use when building an MCP server in TypeScript for Claude or any MCP client, especially one that reads a website or a public HTTP API, or when deciding whether a site may be read by an AI agent at all (robots.txt, terms, data licence, Cloudflare or other bot challenges, 403 or 429 to a scripted client).
---

# Build an MCP server

A stdio MCP server in TypeScript with zero runtime dependencies, one npm package, one public repo. When it reads
someone else's site it reads as an anonymous visitor, says who it is, and takes no for an answer.

## 1. Name it

`<site>-mcp`, lower case. `npm view <name>` must answer 404: a taken name means `npx -y <name>` runs a stranger's
package. Tools are `<prefix>_<verb>` with the name's hyphens as underscores. The user agent in every check below is
already the final one, `<name>/<version> (+https://github.com/<owner>/<name>)`.

## 2. Decide whether to build it

For a server that reads someone else's site or data, run every check before writing code. A stop ends the build:
tell the person which check stopped it and why.

| Check | How | Stop when |
| --- | --- | --- |
| robots.txt | Fetch `/robots.txt` once. A 404 disallows nothing. | The pages you need are disallowed for `*`, or AI agents (anthropic-ai, ClaudeBot, Claude-Web) are disallowed by name. |
| Terms | Read the site's terms of use; a robots.txt that allows a path does not lift them. No terms page forbids nothing; say so in the README. | They forbid automated reading or reuse. A restriction you accept (reading only when a person asks, paced) goes in the README. |
| Data licence | Only for a dataset or data API: the dataset's or publisher's own page. | No licence that allows reuse. Credit it in every answer's `source`. |
| Honest client from your own network | One `curl` of a page you need, under the server's user agent. | 403, 429, `cf-mitigated: challenge`, a CAPTCHA or bot-check page. |
| Honest client from a cloud address | The same request once from any cloud machine you have (a VM, a cloud shell, another repo's CI). With none, run it from the new repo's CI before the first release. | Not a stop: it still works on people's own computers. The README says hosted use is refused by the site. |

Never get around a refusal: no browser user agent, no headless browser, no cookies from a browser, no proxy, no
retry of a 403 or 429. A site that refuses honest clients may be asked for access; that e-mail is the person's to
approve and send.

An API that needs a key takes it from an environment variable named in the README, sends it only to that API's
origin, and never prints or logs it.

## 3. Start from the template

Copy `template/` beside this skill into the new repo. Rename the identifiers `example-mcp`, `example_` and
`src/example/` to the server's, and `<owner>` to the repo's owner; leave `example.com` and `.example` in docs and
tests, which are reserved names, not the server's. It holds the hand-written MCP stdio server (`src/mcp/`), the paced
reader (`src/site/`), one file per error class (`src/errors/`), the config, the tests' fake site (`src/test/`), and
`package.json`, `tsconfig.json`, `tsup.config.ts`, `biome.json`, `.github/workflows/ci.yml` and `release.yml`.

Replace the example tool (`src/example/`) with the real ones and keep the rest. The template's reader, redirect,
pacing and identity tests reach the reader through `example_search` with magic queries (`huge`, `403`, `moved`,
`slow`): point them at your first tool instead, keeping every case.

## 4. How it reads: fixed values

| What | Value |
| --- | --- |
| User agent | `<name>/<version> (+<repo url>)`, never a browser's. |
| Operator | `MCP_OPERATOR` adds `; operated by <value>`, checked against `^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$`; anything else stops the start. Whoever hosts it for others names themselves. |
| Pace | One request every 500 ms for a website, 250 ms for a data API that allows it; the first at once. A request whose turn is more than 5 s off is refused, not queued. |
| Requests per call | One or a few. A tool that must walk pages (a site without search) caps the pages it reads, says the cap in its description, and answers what it found with `complete: false` past the cap. |
| Retries | A website: none. A data API: a 500, 502 or 504 once more, in its turn. A refusal (403, 429, 503) never. |
| Redirects | `redirect: 'manual'`, same origin only, at most 3, each one paced. |
| Size and time | 12 MB read while streaming, 20 s timeout per request joined with the client's cancel signal. |
| State | No cookies, no cache, no login. |

## 5. Tools and answers

- Read-only unless the person asked for writes. Descriptions say precisely what the tool answers and what it does
  not.
- An answer is Markdown text, never JSON: a model reads it, and Markdown costs fewer tokens and reads as it is.
  1. A `##` heading naming what was asked: `## Telia Lietuva, AB (121215434)`, `## Vinted: "nike", 2 of 20`.
  2. Several results that share fields: one table, a row each, the link in its own column as `[open](url)`. One
     record: `**Label:** value` lines, a `###` heading per group of them.
  3. Labels in English; values in the source's own words, numbers as the source gives them (no rounding, no
     thousands separators), dates as `YYYY-MM-DD`. A missing optional value is `—`.
  4. Nothing found is one sentence that says what was searched: `No listings for "nike" in lt.`
  5. The last line: `_Source: <publisher, dataset or site>, <licence or "public pages">, read <YYYY-MM-DD>._`
  Errors stay plain sentences with `isError`.
- A page that is neither results nor the site's own "nothing found" is `UnreadableError`, never an empty list. A site
  without search is empty only after its last page.
- A field every entry has is required: missing, it is an error, not a gap. A field the site really leaves out on some
  entries (a description, a photo) is `—`, and the tool description says which fields can be missing.
- Read values by the site's stable attributes (`id`, `aria-labelledby`, `data-*`, embedded JSON). Where it has none,
  class names and heading text will do, held by a fixture from the real page.
- Text people wrote on the site reaches the model as data: the tool description says so. Strip phones and e-mail
  addresses from it (`[phone removed]`, `[email removed]`).

## 6. Tests first

`node --test` against a fake site on 127.0.0.1, with fixtures trimmed from real pages (no personal data). A saved page
lives in a top-level `fixtures/` directory, outside `src/`, read with `readFileSync`, so the linter never reads a
third-party page; a small one may stay a TypeScript string in `src/test/`. Write each test before its code and watch
it fail on its assertion: give a new tool a stub that answers nothing first, so the test fails on the answer and not
on a missing module. Every server covers:

- results read, the limit, the empty state, an unreadable page, a page past the size limit, an optional field absent;
- a refusal sent once and never retried; a challenge; for a data API, a 500 retried once and a second fault an error;
- a redirect followed on the origin, one off it refused, a loop given up after 3;
- pacing, the user agent with and without an operator, a malformed operator refused at start, a cancelled call;
- tools/list, malformed JSON-RPC answered with an error while the server keeps serving, `src/version.ts` equal to
  `package.json`.

## 7. Lint

The template's `biome.json`, with `@biomejs/biome` pinned. Its rules start from `"preset": "recommended"` (not the
deprecated `"recommended": true`), and `biome format --write biome.json` lays the file out so it passes its own check.
Every rule is an error: never a warn, an off or a `biome-ignore`. One class per file (`src/errors/<kebab-name>.ts`),
at most 3 parameters, cognitive complexity 15, 150 lines per function, 600 per file, test files included: split a
long test file by subject.

## 8. Release

1. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
2. A live smoke over stdio: initialize, tools/list, one real call per tool, at most 3 requests to the site.
3. `npm pack --dry-run` (npm comes with Node) lists only `dist/`, `README.md`, `LICENSE` and `package.json`.
4. README: what it can do (a table of tools), install (Claude Code, Claude Desktop, any MCP client), how it treats
   the site, develop, "Not affiliated with <site>."
5. A public repo, MIT, CI green on main.
6. The first version is published by a person, since npm needs their two-factor sign-in: `npm publish --access
   public`, then `npm trust github <name> --file release.yml --repo <owner>/<name> --allow-publish`, which lets the
   repo's `release.yml` publish every later version through GitHub's OIDC with no token stored anywhere.
7. Every later version: bump `package.json` and `src/version.ts` together (a fix is a patch), commit `chore: X.Y.Z`,
   and push the tag `vX.Y.Z`; `release.yml` checks the tag against `package.json` and publishes. Then a GitHub
   release for the tag.

## Common mistakes

| Mistake | Instead |
| --- | --- |
| `response.body.cancel()` inside `for await (const chunk of response.body)` past the size limit | Throw: leaving the loop cancels the stream, and a cancel inside it throws "ReadableStream is locked". |
| Checking only from your own network | Check from a cloud address too: a site can answer home and challenge cloud. |
| A long-lived npm token in CI | Trusted publishing (`npm trust github`); npm ends direct publishing with tokens that skip two-factor sign-in. |
| Adding a dependency for parsing or for MCP | Node's `fetch` and the template's `src/mcp/`. |

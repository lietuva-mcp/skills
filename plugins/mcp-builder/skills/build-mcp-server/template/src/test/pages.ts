/** Pages of the fictional site the example tool reads, kept as strings so no HTML file is linted. */

export type Tile = { id: string; href: string; title: string }

/** A search page: its result tiles, each a data-result-id holding one data-result-link, among markup not read. */
export function resultsPage(tiles: Tile[]): string {
  const items = tiles
    .map(
      ({ id, href, title }) => `
      <li data-result-id="${id}">
        <a data-result-link href="${href}">${title}</a>
        <p class="snippet">A line the tool does not read.</p>
      </li>`,
    )
    .join('')
  return `<!doctype html>
<html><head><title>Search · Example</title></head><body>
  <form role="search"><input name="q"></form>
  <ol id="results">${items}
  </ol>
</body></html>`
}

export const BIKES: Tile[] = [
  { id: 'b-1', href: '/pages/b-1', title: 'A red <em>bicycle</em> &amp; its bell' },
  { id: 'b-2', href: '/pages/b-2?from=search', title: '  A blue\n   tandem ' },
  { id: 'b-3', href: '/pages/b-3', title: 'A folding bike' },
]

export const CONTACTS: Tile = {
  id: 'c-1',
  href: '/pages/c-1',
  title:
    'Selling my 2019 bike, 4500 km: call +44 20 7946 0958 or 020 7946 0959, or write ann.lee@example.org.',
}

export const EMPTY_PAGE =
  '<!doctype html><html><body><p id="no-results">Nothing matched your search.</p></body></html>'

export const CHANGED_PAGE =
  '<!doctype html><html><body><h1>We have moved things around</h1></body></html>'

export const CHALLENGE_PAGE =
  '<!doctype html><html><head><title>Just a moment...</title></head><body>Checking your browser.</body></html>'

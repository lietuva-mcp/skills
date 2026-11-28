import { UnreadableError } from '#errors/unreadable-error'
import { withoutContacts } from '#site/contacts'
import { plain, unescaped } from '#site/html'
import type { Page } from '#site/reader'

/** One search result, in the site's own words. */
export type Result = { id: string; title: string; url: string }

/** The search's own "nothing matched": only it proves a search found nothing. */
const EMPTY = 'id="no-results"'
/** A result tile, by the hooks the site keeps stable: its data-result-id, and one data-result-link inside. */
const TILE = /<li data-result-id="([^"]*)">(.*?)<\/li>/gs
const LINK = /<a data-result-link href="([^"]*)">(.*?)<\/a>/s

/** The first limit results of a search page, in the page's order; a page that is neither is unreadable. */
export function readResults(page: Page, limit: number): Result[] {
  if (page.text.includes(EMPTY)) return []
  const results: Result[] = []
  for (const [, id = '', tile = ''] of page.text.matchAll(TILE)) {
    if (results.length === limit) break
    results.push(resultFrom(unescaped(id), tile, page.at))
  }
  if (results.length === 0) throw new UnreadableError()
  return results
}

/** One tile's result; a tile missing a field, or linking off the site, is an error, not a gap. */
function resultFrom(id: string, tile: string, at: URL): Result {
  const link = LINK.exec(tile)
  const url = pageOnSite(unescaped(link?.[1] ?? ''), at)
  const title = withoutContacts(plain(link?.[2] ?? ''))
  if (id === '' || url === null || title === '') throw new UnreadableError()
  return { id, title, url }
}

/** href as an address on the site, or null for none or one elsewhere. */
function pageOnSite(href: string, at: URL): string | null {
  if (href === '') return null
  try {
    const url = new URL(href, at)
    return url.origin === at.origin ? url.href : null
  } catch {
    return null
  }
}

import type { Result } from '#example/results'
import { link, sourceLine, table } from '#site/markdown'

const SOURCE = 'example.com, public pages'

/** A search's answer: a heading naming the search, a row per result, and the source; nothing found is a sentence. */
export function resultsMarkdown(query: string, results: Result[], read: Date): string {
  const source = sourceLine(SOURCE, read)
  if (results.length === 0) return `No results for "${query}" on example.com.\n\n${source}`
  const count = `${results.length} ${results.length === 1 ? 'result' : 'results'}`
  const rows = results.map((result) => [result.id, result.title, link(result.url)])
  return [
    `## example.com: "${query}", ${count}`,
    '',
    table(['ID', 'Title', 'Link'], rows),
    '',
    source,
  ].join('\n')
}

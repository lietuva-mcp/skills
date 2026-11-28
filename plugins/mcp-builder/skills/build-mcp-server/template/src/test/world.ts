import type { ServerResponse } from 'node:http'
import { configFrom } from '#config'
import { serverFor } from '#serve'
import { Client } from '#test/client'
import { FakeSite, html, redirect } from '#test/fake-site'
import { BIKES, CHALLENGE_PAGE, CHANGED_PAGE, CONTACTS, EMPTY_PAGE, resultsPage } from '#test/pages'

/** A promise and the function that settles it. */
type Latch = { done: Promise<void>; open: () => void }

function latch(): Latch {
  let open: () => void = () => undefined
  const done = new Promise<void>((resolve) => {
    open = resolve
  })
  return { done, open }
}

export type World = {
  client: Client
  site: FakeSite
  /** Another origin, which a redirect must never reach. */
  elsewhere: FakeSite
  /** The slow search reached the site, and the site saw it dropped. */
  slow: { asked: Promise<void>; dropped: Promise<void> }
}

type Answer = (response: ServerResponse, origins: { elsewhere: string }) => void

/** How the fake site answers its search, by the words searched. */
const SEARCHES: Record<string, Answer> = {
  bikes: (response) => html(response, resultsPage(BIKES)),
  contacts: (response) => html(response, resultsPage([CONTACTS])),
  nothing: (response) => html(response, EMPTY_PAGE),
  changed: (response) => html(response, CHANGED_PAGE),
  untitled: (response) => html(response, resultsPage([{ ...CONTACTS, title: ' <b></b> ' }])),
  unlinked: (response) => html(response, resultsPage([{ ...CONTACTS, href: '' }])),
  offsite: (response) =>
    html(response, resultsPage([{ ...CONTACTS, href: 'https://elsewhere.example/pages/c-1' }])),
  huge: (response) => html(response, 'x'.repeat(13 * 1024 * 1024)),
  403: (response) => html(response, '', 403),
  429: (response) => html(response, '', 429),
  503: (response) => html(response, '', 503),
  challenge: (response) => {
    response.writeHead(403, { 'content-type': 'text/html', 'cf-mitigated': 'challenge' })
    response.end(CHALLENGE_PAGE)
  },
  moved: (response) => redirect(response, '/search?q=bikes'),
  away: (response, { elsewhere }) => redirect(response, `${elsewhere}/search?q=bikes`),
  loop: (response) => redirect(response, '/search?q=loop'),
}

const worlds: World[] = []

/** Closes every world a test made; each test file runs it after each test. */
export async function closeWorlds(): Promise<void> {
  for (const world of worlds.splice(0)) {
    await world.client.close()
    await world.site.close()
    await world.elsewhere.close()
  }
}

/** The server under test, initialized, over a fake of the site; env is the whole environment it starts with. */
export async function world(env: Record<string, string> = {}): Promise<World> {
  const elsewhere = await FakeSite.start((_request, response) => html(response, EMPTY_PAGE))
  const asked = latch()
  const dropped = latch()
  const site = await FakeSite.start((_request, response, url) => {
    const query = url.searchParams.get('q') ?? ''
    if (url.pathname !== '/search') return html(response, '', 404)
    if (query === 'slow') {
      // Never answered: the request stays open until the server drops it.
      response.on('close', dropped.open)
      return asked.open()
    }
    const answer = SEARCHES[query]
    if (answer === undefined) return html(response, '', 404)
    return answer(response, { elsewhere: elsewhere.origin })
  })
  const client = new Client(serverFor({ ...configFrom(env), origin: new URL(site.origin) }))
  await client.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
  const made = { client, site, elsewhere, slow: { asked: asked.done, dropped: dropped.done } }
  worlds.push(made)
  return made
}

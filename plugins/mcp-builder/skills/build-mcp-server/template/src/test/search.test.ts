import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

test("a search answers the page's results in order, each with its id, title and address", async () => {
  const { client, site } = await world()
  const answer = await client.call('example_search', { query: '  bikes ' })
  assert.equal(answer.isError, false, answer.text)
  assert.deepEqual(answer.json.results, [
    { id: 'b-1', title: 'A red bicycle & its bell', url: `${site.origin}/pages/b-1` },
    { id: 'b-2', title: 'A blue tandem', url: `${site.origin}/pages/b-2?from=search` },
    { id: 'b-3', title: 'A folding bike', url: `${site.origin}/pages/b-3` },
  ])
  assert.equal(site.seen[0]?.pathname, '/search')
  assert.equal(site.seen[0]?.searchParams.get('q'), 'bikes')
})

test('limit cuts the list at its first results', async () => {
  const { client } = await world()
  const answer = await client.call('example_search', { query: 'bikes', limit: 2 })
  assert.equal(answer.isError, false, answer.text)
  const ids = (answer.json.results as { id: string }[]).map((result) => result.id)
  assert.deepEqual(ids, ['b-1', 'b-2'])
})

test('bad arguments are refused before the site is asked', async () => {
  const { client, site } = await world()
  for (const args of [
    {},
    { query: '  ' },
    { query: 5 },
    { query: 'a'.repeat(201) },
    { query: 'bikes', limit: 0 },
    { query: 'bikes', limit: 21 },
    { query: 'bikes', limit: 2.5 },
    { query: 'bikes', limit: '2' },
  ]) {
    const answer = await client.call('example_search', args)
    assert.equal(answer.isError, true, `${JSON.stringify(args)} answered ${answer.text}`)
  }
  assert.equal(site.seen.length, 0)
})

test("the site's own empty state is an empty list, not an error", async () => {
  const { client } = await world()
  const answer = await client.call('example_search', { query: 'nothing' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(answer.text, '{"results":[]}')
})

test('a page that is neither results nor the empty state is an error, not an empty list', async () => {
  const { client } = await world()
  for (const query of ['changed', 'untitled', 'unlinked', 'offsite']) {
    const answer = await client.call('example_search', { query })
    assert.equal(answer.isError, true, `${query} answered ${answer.text}`)
    assert.match(answer.text, /not one these tools can read/, query)
  }
})

test('a phone number or e-mail address in a title is removed, and the other numbers kept', async () => {
  const { client } = await world()
  const answer = await client.call('example_search', { query: 'contacts' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    (answer.json.results as { title: string }[])[0]?.title,
    'Selling my 2019 bike, 4500 km: call [phone removed] or [phone removed], or write [email removed].',
  )
})

import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { tableRows, withoutDate } from '#test/markdown'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

test("a search answers the page's results in order, each with its id, title and address", async () => {
  const { client, site } = await world()
  const answer = await client.call('example_search', { query: '  bikes ' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      '## example.com: "bikes", 3 results',
      '',
      '| ID | Title | Link |',
      '| --- | --- | --- |',
      `| b-1 | A red bicycle & its bell | [open](${site.origin}/pages/b-1) |`,
      `| b-2 | A blue tandem | [open](${site.origin}/pages/b-2?from=search) |`,
      `| b-3 | A folding bike | [open](${site.origin}/pages/b-3) |`,
      '',
      '_Source: example.com, public pages, read DATE._',
    ].join('\n'),
  )
  assert.equal(site.seen[0]?.pathname, '/search')
  assert.equal(site.seen[0]?.searchParams.get('q'), 'bikes')
})

test('limit cuts the list at its first results', async () => {
  const { client } = await world()
  const answer = await client.call('example_search', { query: 'bikes', limit: 2 })
  assert.equal(answer.isError, false, answer.text)
  assert.deepEqual(
    tableRows(answer.text).map((row) => row[0]),
    ['b-1', 'b-2'],
  )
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

test("the site's own empty state is one sentence saying what was searched, not an error", async () => {
  const { client } = await world()
  const answer = await client.call('example_search', { query: 'nothing' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    'No results for "nothing" on example.com.\n\n_Source: example.com, public pages, read DATE._',
  )
})

test('an answer is Markdown, never JSON', async () => {
  const { client } = await world()
  for (const query of ['bikes', 'nothing']) {
    const answer = await client.call('example_search', { query })
    assert.throws(() => JSON.parse(answer.text), SyntaxError, query)
  }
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
    tableRows(answer.text)[0]?.[1],
    'Selling my 2019 bike, 4500 km: call [phone removed] or [phone removed], or write [email removed].',
  )
})

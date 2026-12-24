import { expect, test, mock } from 'claude-code/testing'

const PANE = {
  plugin: 'worksheet',
  component: 'Pane',
  requestId: 'worksheet',
  props: { title: 'Worksheet', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

const stale = {
  items: [{ id: 'a5', group: 'Ancien', status: 'ouvert', title: 'Question ancienne', body: 'reste' }],
  answers: { a5: 'A' },
}
const long = Array.from({ length: 12 }, (_, i) => `ligne ${i + 1}`).join('\n')
const round = ['a1', 'a2', 'a3', 'a4'].map(id => ({ id, group: 'G', status: 'ouvert', title: `T ${id}`, body: long }))

let sid = 'S2'

async function start($: any, on: any) {
  sid = 'S2'
  on('command.register', () => ({ value: { command: 'worksheet' } }))
  on('tool.register', () => ({ value: {} }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: sid }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

// what a session reads back, after another one worked on the same store
async function readAs($: any, id: string) {
  sid = id
  return JSON.stringify(await $.tool.call({ tool: 'mcp__worksheet__show' }))
}

test('a new session does not show the items and answers of an earlier one', async ($, on) => {
  mock.store(on, { 'items:S1': stale.items, 'answers:S1': stale.answers })
  await start($, on)
  await $.tool.call({ tool: 'mcp__worksheet__show', items: round })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Question ancienne/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /T a1/ })).toBeDefined()
  await ui.unmount()
})

test('a long body is drawn whole', async ($, on) => {
  mock.store(on, {})
  await start($, on)
  await $.tool.call({ tool: 'mcp__worksheet__show', items: round })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /ligne 12/ }))).toBeDefined()
  await ui.unmount()
})

test('the contract: publish, replace, single read then clear', async ($, on) => {
  mock.store(on, {})
  await start($, on)
  await $.tool.call({ tool: 'mcp__worksheet__show', items: round })
  await $.tool.call({ tool: 'mcp__worksheet__show', items: [round[0]], replace: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /T a2/ })).toBeUndefined()
  await ui.unmount()
  const first = await $.tool.call({ tool: 'mcp__worksheet__show' })
  const second = await $.tool.call({ tool: 'mcp__worksheet__show' })
  expect(JSON.stringify(second)).toContain('{}')
  expect(first).toBeDefined()
})

test('the same session keeps its worksheet through a reload', async ($, on) => {
  mock.store(on, { 'items:S2': stale.items, 'answers:S2': stale.answers })
  await start($, on)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Question ancienne/ })).toBeDefined()
  await ui.unmount()
})

test('a session that starts leaves the answers of another one in the store', async ($, on) => {
  mock.store(on, { 'items:S1': stale.items, 'answers:S1': stale.answers })
  await start($, on)
  await $.tool.call({ tool: 'mcp__worksheet__show', items: round })
  await $.tool.call({ tool: 'mcp__worksheet__show', items: [round[0]], replace: true })
  expect(await readAs($, 'S2')).not.toContain('a5')
  expect(await readAs($, 'S1')).toContain('a5')
})

test('a read before any answer keeps the questions', async ($, on) => {
  mock.store(on, {})
  await start($, on)
  await $.tool.call({ tool: 'mcp__worksheet__show', items: round })
  await $.tool.call({ tool: 'mcp__worksheet__show' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /T a1/ })).toBeDefined()
  await ui.unmount()
})

test('worksheets of old sessions are dropped past the last twenty', async ($, on) => {
  const old = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`answers:O${i}`, { a1: 'x' }]))
  mock.store(on, old)
  await start($, on)
  expect(await readAs($, 'O0')).not.toContain('a1')
  expect(await readAs($, 'O24')).toContain('a1')
})

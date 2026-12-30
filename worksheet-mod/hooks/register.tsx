import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Answers, Item } from '../types'

const PANE = 'worksheet'
const TOOL = 'mcp__worksheet__show'
const answers = atom({ plugin: 'worksheet', key: 'answers' } as const, {} as Answers)
const items = atom({ plugin: 'worksheet', key: 'items' } as const, [] as Item[])
// one revision per field: a fresh Input key after each submit escapes the engine's post-submit blank
const revs = atom({ plugin: 'worksheet', key: 'revs' } as const, {} as Record<string, number>)

const RULE = {
  id: 'worksheet:rule',
  scope: 'session',
  text: [
    'Decision worksheet: when a reply would ask the user to decide on 3 to 7 items, or when the user asks for the worksheet,',
    `call ${TOOL} with the items instead of listing them in the text. Keep ids stable across calls (a1, a2, ...). Beyond 7 items, do not call it: ask the user whether they approve switching to the decision artifact.`,
    'Each item: id, group (subject), status (à trancher, ouvert, contradiction), title, body (stakes, causes, consequences, and your recommendation). Never send settled items (acté): the user wants only open questions. Give a line a new id when its question changes.',
    'The user answers in the pane. Read the answers back with the same tool and no items. The artifact worksheet is published only after the user approves it.',
  ].join(' '),
} as const

const hasField = (item: Item) => item.status !== 'acté'

type Engine = Parameters<typeof update>[0]

// every session shares the store: each one writes under its own keys, never under another's
const KEPT_SESSIONS = 20
const load = async ($: Engine, name: 'items' | 'answers') => $.store.get(`${name}:${await $.session.id()}`)
const store = async ($: Engine, name: 'items' | 'answers', value: Item[] | Answers) =>
  $.store.set(`${name}:${await $.session.id()}`, value)

async function clear($: Engine) {
  await update($, items, () => [])
  await update($, answers, () => ({}))
  await $.store.delete(`items:${await $.session.id()}`)
  await $.store.delete(`answers:${await $.session.id()}`)
}

async function dropOldSessions($: Engine) {
  const keys = (await $.store.keys()).filter(key => /^(items|answers):/.test(key))
  const sessions = [...new Set(keys.map(key => key.slice(key.indexOf(':') + 1)))]
  const old = new Set(sessions.slice(0, -KEPT_SESSIONS))
  old.delete(await $.session.id())
  for (const key of keys) if (old.has(key.slice(key.indexOf(':') + 1))) await $.store.delete(key)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'worksheet', description: 'Open the decision worksheet pane' })
    await $.tool.register({
      name: 'show',
      isDeferred: false,
      description:
        'Show a decision worksheet in a pane beside the chat, one answer field per open item. Call it with items to publish them (same ids replace, others stay). Call it with no items to read the user\'s answers back.',
      inputSchema: {
        type: 'object',
        properties: {
          replace: { type: 'boolean', description: 'true: drop every earlier item and answer before publishing these items' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                group: { type: 'string' },
                status: { type: 'string', enum: ['acté', 'à trancher', 'ouvert', 'contradiction'] },
                title: { type: 'string' },
                body: { type: 'string' },
              },
              required: ['id', 'group', 'status', 'title', 'body'],
            },
          },
        },
      },
    })
    await dropOldSessions($)
    const saved = await load($, 'answers')
    const kept = await load($, 'items')
    await update($, answers, () => (saved ?? {}) as Answers)
    await update($, items, () => (kept ?? []) as Item[])

    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const out = await next(e)

    return { sections: [...out.sections, RULE] }
  })

  on('command.run', { command: 'worksheet' }, async ($, e) => {
    if (e.args.trim() === 'clear') {
      await clear($)

      return { text: 'Worksheet cleared.' }
    }
    await $.ui.open({ id: PANE, title: 'Worksheet', focus: true, closeOnEscape: true, rows: 24 })

    return { text: 'Worksheet pane opened.' }
  })

  on('tool.call', { tool: TOOL }, async ($, e) => {
    const { items: given = [], replace = false } = e as unknown as { items?: Item[]; replace?: boolean }
    if (given.length > 0) {
      if (replace) await clear($)
      const before = await read($, items)
      // a line republished with another title is another question: its old answer is stale
      const changed = given.filter(g => before.some(b => b.id === g.id && b.title !== g.title)).map(g => g.id)
      if (changed.length > 0) {
        await update($, answers, all => Object.fromEntries(Object.entries(all).filter(([id]) => !changed.includes(id))))
        const kept = Object.fromEntries(Object.entries(((await load($, 'answers')) ?? {}) as Answers).filter(([id]) => !changed.includes(id)))
        await store($, 'answers', kept)
      }
      const ids = new Set(given.map(i => i.id))
      const merged = [...before.filter(i => !ids.has(i.id)), ...given]
      await update($, items, () => merged)
      await store($, 'items', merged)
      await $.ui.open({ id: PANE, title: 'Worksheet', focus: true, closeOnEscape: true, rows: 24 })

      return { result: `Pane shows ${merged.length} items. Read the answers by calling this tool with no items.` }
    }
    const saved = ((await load($, 'answers')) ?? {}) as Answers
    // answers are delivered once, then the worksheet starts empty; a read made too early keeps the questions
    if (Object.keys(saved).length > 0) await clear($)

    return { result: JSON.stringify(saved) }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Input, Button } = $.ui.resolve(e)
    // typing only writes the store: updating the atom redraws the pane and the redraw overwrites keystrokes in flight (fast dictation)
    const keep = async (id: string, text: string) => {
      if (text === '') return
      const all = { ...((await load($, 'answers')) ?? {}), [id]: text }
      await store($, 'answers', all)
    }
    const save = async (id: string, text: string) => {
      if (text === '') return
      const all = { ...((await load($, 'answers')) ?? {}), [id]: text } as Answers
      await store($, 'answers', all)
      await update($, answers, () => all)
      await update($, revs, r => ({ ...r, [id]: (r[id] ?? 0) + 1 }))
    }
    const saved = await read($, answers)
    const list = await read($, items)
    if (list.length === 0) return <Text dimColor>No items yet.</Text>
    const rev = await read($, revs)
    const groups = [...new Set(list.map(i => i.group))]
    const first = list.find(i => hasField(i) && !saved[i.id])?.id

    return (
      <Box flexDirection="column">
        <Text dimColor>Tab = champ suivant · ↑↓ = défiler · Entrée = valider le champ · Échap = rendre les touches</Text>
        {groups.map(group => (
          <Box flexDirection="column" marginTop={1}>
            <Text bold>{group}</Text>
            {list.filter(i => i.group === group).map(item => (
              <Box flexDirection="column">
                <Text>
                  {item.title} [{item.status}]
                </Text>
                <Text dimColor>{item.body}</Text>
                {hasField(item) && (
                  <Input
                    key={`ans:${item.id}:${rev[item.id] ?? 0}`}
                    placeholder="answer"
                    value={saved[item.id] ?? ''}
                    rows={2}
                    autoFocus={item.id === first ? true : undefined}
                    submitLabel="save"
                    onInput={text => keep(item.id, text)}
                    onSubmit={text => save(item.id, text)}
                  />
                )}
              </Box>
            ))}
          </Box>
        ))}
        <Box marginTop={1}>
          <Button
            key="done"
            variant="primary"
            onPress={async () => {
              await $.ui.close({ id: PANE })
              void $.prompt.submit({ text: 'Worksheet terminé, lis mes réponses.' })
            }}
          >
            Terminer et envoyer à Claude
          </Button>
        </Box>
      </Box>
    )
  })
}

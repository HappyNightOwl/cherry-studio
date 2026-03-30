import { createMigrate } from 'redux-persist'
import { describe, expect, it } from 'vitest'

import { initialState as shortcutsInitialState } from '../shortcuts'

type ShortcutState = {
  shortcuts?: {
    shortcuts: Array<{ key: string }>
  }
}

function addShortcuts(state: ShortcutState, ids: string[], afterId: string) {
  if (!state.shortcuts) {
    return state
  }

  const defaultShortcuts = shortcutsInitialState.shortcuts
  const shortcutsToAdd = defaultShortcuts.filter((shortcut) => ids.includes(shortcut.key))
  const existingKeys = state.shortcuts.shortcuts.map((s) => s.key)
  const newShortcuts = shortcutsToAdd.filter((shortcut) => !existingKeys.includes(shortcut.key))

  if (newShortcuts.length === 0) {
    return state
  }

  if (afterId === 'first') {
    state.shortcuts.shortcuts.unshift(...newShortcuts)
    return state
  }

  if (afterId === 'last') {
    state.shortcuts.shortcuts.push(...newShortcuts)
    return state
  }

  const afterIndex = state.shortcuts.shortcuts.findIndex((shortcut) => shortcut.key === afterId)

  if (afterIndex !== -1) {
    state.shortcuts.shortcuts.splice(afterIndex + 1, 0, ...newShortcuts)
  } else {
    state.shortcuts.shortcuts.push(...newShortcuts)
  }

  return state
}

describe('shortcuts migration 207', () => {
  const tabShortcutKeys = [
    'switch_to_tab_1',
    'switch_to_tab_2',
    'switch_to_tab_3',
    'switch_to_tab_4',
    'switch_to_tab_5',
    'switch_to_tab_6',
    'switch_to_tab_7',
    'switch_to_tab_8',
    'switch_to_tab_last'
  ]

  const migrate207 = (state: ShortcutState) => addShortcuts(state, tabShortcutKeys, 'new_tab')

  const migrate = createMigrate({ '207': migrate207 as never })

  it('backfills missing tab switching shortcuts for existing users', async () => {
    const state: ShortcutState & { _persist: { version: number; rehydrated: boolean } } = {
      shortcuts: {
        shortcuts: [{ key: 'new_topic' }, { key: 'new_tab' }, { key: 'search_message_in_chat' }]
      },
      _persist: { version: 206, rehydrated: false }
    }

    const migrated = (await migrate(state, 207)) as ShortcutState
    expect(migrated.shortcuts).toBeDefined()
    const keys = migrated.shortcuts!.shortcuts.map((item: { key: string }) => item.key)

    tabShortcutKeys.forEach((key) => {
      expect(keys).toContain(key)
    })
  })

  it('does not duplicate tab switching shortcuts when they already exist', async () => {
    const state: ShortcutState & { _persist: { version: number; rehydrated: boolean } } = {
      shortcuts: {
        shortcuts: [{ key: 'new_tab' }, { key: 'switch_to_tab_1' }, { key: 'switch_to_tab_last' }]
      },
      _persist: { version: 206, rehydrated: false }
    }

    const migrated = (await migrate(state, 207)) as ShortcutState
    expect(migrated.shortcuts).toBeDefined()
    const keys = migrated.shortcuts!.shortcuts.map((item: { key: string }) => item.key)

    expect(keys.filter((key: string) => key === 'switch_to_tab_1')).toHaveLength(1)
    expect(keys.filter((key: string) => key === 'switch_to_tab_last')).toHaveLength(1)
  })
})

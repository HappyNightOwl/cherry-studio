import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useTabShortcuts } from '../useTabShortcuts'

// Capture shortcut callbacks registered by useShortcut
const shortcutCallbacks: Record<string, () => void> = {}

vi.mock('@renderer/hooks/useShortcuts', () => ({
  useShortcut: vi.fn((key: string, callback: () => void) => {
    shortcutCallbacks[key] = callback
  })
}))

const mockSetActiveTab = vi.fn()
vi.mock('@renderer/services/TabsService', () => ({
  default: {
    setActiveTab: (...args: unknown[]) => mockSetActiveTab(...args)
  }
}))

const mockHideMinappPopup = vi.fn()
vi.mock('@renderer/hooks/useMinappPopup', () => ({
  useMinappPopup: () => ({
    hideMinappPopup: mockHideMinappPopup
  })
}))

let mockTabs: Array<{ id: string; path: string }> = []
vi.mock('@renderer/store', () => ({
  useAppSelector: vi.fn((selector: (state: { tabs: { tabs: typeof mockTabs } }) => unknown) =>
    selector({ tabs: { tabs: mockTabs } })
  )
}))

function createTabs(count: number): Array<{ id: string; path: string }> {
  return Array.from({ length: count }, (_, i) => ({
    id: `tab-${i + 1}`,
    path: `/path-${i + 1}`
  }))
}

describe('useTabShortcuts', () => {
  const originalNavigate = window.navigate

  beforeEach(() => {
    vi.clearAllMocks()
    // Clear captured callbacks
    for (const key of Object.keys(shortcutCallbacks)) {
      delete shortcutCallbacks[key]
    }
    mockTabs = []
    mockHideMinappPopup.mockReset()
    window.navigate = vi.fn() as typeof window.navigate
  })

  afterEach(() => {
    window.navigate = originalNavigate
  })

  describe('shortcut registration', () => {
    it('should register all 10 shortcuts', () => {
      mockTabs = createTabs(3)
      renderHook(() => useTabShortcuts())

      const expectedKeys = [
        'switch_to_tab_1',
        'switch_to_tab_2',
        'switch_to_tab_3',
        'switch_to_tab_4',
        'switch_to_tab_5',
        'switch_to_tab_6',
        'switch_to_tab_7',
        'switch_to_tab_8',
        'switch_to_tab_last',
        'new_tab'
      ]

      for (const key of expectedKeys) {
        expect(shortcutCallbacks[key]).toBeDefined()
        expect(typeof shortcutCallbacks[key]).toBe('function')
      }
    })
  })

  describe('direct tab switching', () => {
    it('should switch to tab 1 when Cmd+1 is triggered', () => {
      mockTabs = createTabs(5)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_1']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-1')
    })

    it('should switch to tab 3 when Cmd+3 is triggered', () => {
      mockTabs = createTabs(5)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_3']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-3')
    })

    it('should switch to tab 8 when Cmd+8 is triggered with 8+ tabs', () => {
      mockTabs = createTabs(8)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_8']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-8')
    })
  })

  describe('last tab shortcut', () => {
    it('should switch to last tab (tab 5) when Cmd+9 is triggered with 5 tabs', () => {
      mockTabs = createTabs(5)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_last']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-5')
    })

    it('should switch to last tab (tab 1) when Cmd+9 is triggered with 1 tab', () => {
      mockTabs = createTabs(1)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_last']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-1')
    })
  })

  describe('clamping behavior', () => {
    it('should clamp to last tab when shortcut index exceeds tab count', () => {
      mockTabs = createTabs(3)
      renderHook(() => useTabShortcuts())

      // Cmd+5 with only 3 tabs → should go to tab 3 (last)
      shortcutCallbacks['switch_to_tab_5']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-3')
    })

    it('should clamp Cmd+8 to last tab when fewer than 8 tabs exist', () => {
      mockTabs = createTabs(2)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_8']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-2')
    })
  })

  describe('zero tabs edge case', () => {
    it('should not call setActiveTab when there are no tabs', () => {
      mockTabs = []
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_1']()
      expect(mockSetActiveTab).not.toHaveBeenCalled()
    })

    it('should not call setActiveTab for last tab shortcut with no tabs', () => {
      mockTabs = []
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_last']()
      expect(mockSetActiveTab).not.toHaveBeenCalled()
    })
  })

  describe('single tab', () => {
    it('should switch to the only tab when Cmd+1 is triggered', () => {
      mockTabs = createTabs(1)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_1']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-1')
    })

    it('should clamp to the only tab when a higher shortcut is triggered', () => {
      mockTabs = createTabs(1)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['switch_to_tab_4']()
      expect(mockSetActiveTab).toHaveBeenCalledWith('tab-1')
    })
  })

  describe('new tab shortcut', () => {
    it('should navigate to launchpad when new tab shortcut is triggered', () => {
      mockTabs = createTabs(2)
      renderHook(() => useTabShortcuts())

      shortcutCallbacks['new_tab']()
      expect(mockHideMinappPopup).toHaveBeenCalledTimes(1)
      expect(window.navigate).toHaveBeenCalledWith('/launchpad')
    })
  })
})

import { useMinappPopup } from '@renderer/hooks/useMinappPopup'
import TabsService from '@renderer/services/TabsService'
import { useAppSelector } from '@renderer/store'
import { useCallback } from 'react'

import { useShortcut } from './useShortcuts'

export const useTabShortcuts = () => {
  const tabs = useAppSelector((state) => state.tabs.tabs)
  const { hideMinappPopup } = useMinappPopup()

  // Helper to switch to tab by index
  const switchToTab = useCallback(
    (index: number) => {
      if (tabs.length === 0) return
      const clampedIndex = Math.min(index, tabs.length - 1)
      if (clampedIndex >= 0 && clampedIndex < tabs.length) {
        TabsService.setActiveTab(tabs[clampedIndex].id)
      }
    },
    [tabs]
  )

  // Switch to tab 1-8
  useShortcut('switch_to_tab_1', () => switchToTab(0))
  useShortcut('switch_to_tab_2', () => switchToTab(1))
  useShortcut('switch_to_tab_3', () => switchToTab(2))
  useShortcut('switch_to_tab_4', () => switchToTab(3))
  useShortcut('switch_to_tab_5', () => switchToTab(4))
  useShortcut('switch_to_tab_6', () => switchToTab(5))
  useShortcut('switch_to_tab_7', () => switchToTab(6))
  useShortcut('switch_to_tab_8', () => switchToTab(7))

  // Switch to last tab
  useShortcut('switch_to_tab_last', () => switchToTab(tabs.length - 1))

  useShortcut('new_tab', () => {
    hideMinappPopup()
    window.navigate('/launchpad')
  })
}

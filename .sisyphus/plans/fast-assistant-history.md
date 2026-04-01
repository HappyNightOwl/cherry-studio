# Work Plan: Fast Assistant Chat History Persistence

## TL;DR

> **Quick Summary**: Add persistence for fast assistant (mini window) chats so they can be viewed later in the main app. Mini window chats currently exist only in memory and are lost when closed. This plan adds a toggle setting (default: ON) to save chats as regular topics under a dedicated "Quick Chats" assistant.
> 
> **Deliverables**:
> - Setting toggle: `enableQuickAssistantHistory` (default: true)
> - Default "Quick Chats" system assistant (lazy-created on first use)
> - Topic creation and message persistence for each mini window session
> - History visible in main app under "Quick Chats" assistant
> 
> **Estimated Effort**: Medium (6-8 hours)
> **Parallel Execution**: NO - Sequential commits with dependencies
> **Critical Path**: Setting infrastructure → Default assistant → Topic creation → Message persistence → Main app visibility → Cleanup behavior

---

## Context

### Original Request
User wants to save and view chat history from the fast assistant (mini window). Currently:
- Mini window can be opened via shortcut without focusing main app
- Chats are ephemeral - stored only in Redux memory
- Messages cleared when window closes (ESC or blur)
- User wants to view these chats later like normal chats

### Interview Summary
**Key Decisions**:
- **Setting toggle**: Add `enableQuickAssistantHistory` in settings (default: ON)
- **Direct API mode**: Save direct API chats to a default "Quick Chats" assistant
- **UI approach**: View history in main app only (mini window stays simple)
- **Storage approach**: Save as regular topics using existing IndexedDB infrastructure

### Metis Review Findings
**Identified Gaps** (addressed in this plan):
- Topic lifecycle strategy: New topic per session (clear boundaries)
- Assistant ownership: All mini window chats saved to "Quick Chats" assistant (centralized)
- UI location: "Quick Chats" appears in sidebar as system assistant
- Edge cases: Assistant switching, window crash, concurrent usage
- Technical risks: Redux persistence blacklist, v2.0.0 schema freeze

---

## Work Objectives

### Core Objective
Enable persistent storage for fast assistant (mini window) chat history using existing IndexedDB infrastructure, with user-configurable toggle and seamless integration into main app.

### Concrete Deliverables
1. **Setting toggle** in Settings → Quick Assistant section
2. **"Quick Chats" system assistant** (lazy-created, type: 'system')
3. **Topic creation** on first mini window message per session
4. **Message persistence** via dbService after each message completes
5. **Main app visibility** - Quick Chats assistant in sidebar with topics
6. **Cleanup behavior** - Preserve messages when toggle ON, clear when OFF

### Definition of Done
- [ ] User can enable/disable history saving in settings
- [ ] When enabled, mini window chats persist to IndexedDB
- [ ] Chats viewable in main app under "Quick Chats" assistant
- [ ] When disabled, behavior matches current (ephemeral chats)
- [ ] All existing functionality unchanged

### Must Have
- Toggle setting with default ON
- Default "Quick Chats" assistant creation
- Topic per mini window session
- Message persistence to IndexedDB
- Main app visibility

### Must NOT Have (Guardrails)
- Mini window history UI (keep mini window simple)
- Redux blacklist modification (blocked)
- IndexedDB schema changes (blocked until v2.0.0)
- Auto-migration of existing sessions
- Search/filter specifically for quick chats
- Export functionality for quick chats
- Sync between main app and mini window real-time

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES - Vitest + Playwright
- **Automated tests**: TDD (failing test → implementation → passing test)
- **Framework**: Vitest for unit, Playwright for E2E
- **TDD approach**: Each commit includes tests first

### QA Policy
Every task MUST include agent-executed QA scenarios with:
- **Frontend/UI**: Playwright with specific selectors
- **IndexedDB verification**: Direct database queries
- **Evidence saved** to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`

---

## Execution Strategy

### Sequential Commits (Dependencies Required)

This work requires sequential implementation due to dependencies between components:

```
Commit 1: Setting Infrastructure
  ↓ (setting needed by all other commits)
Commit 2: Default Assistant Factory
  ↓ (assistant needed for topic creation)
Commit 3: Topic Creation on Message
  ↓ (topic needed for message persistence)
Commit 4: Message Persistence
  ↓ (messages needed for visibility)
Commit 5: Main App Visibility
  ↓ (verify end-to-end)
Commit 6: Cleanup Behavior
```

### Agent Dispatch Summary

| Commit | Tasks | Recommended Agent |
|--------|-------|-------------------|
| 1 | 1 task: Setting infrastructure | `quick` |
| 2 | 1 task: Default assistant | `quick` |
| 3 | 1 task: Topic creation | `unspecified-high` |
| 4 | 1 task: Message persistence | `unspecified-high` |
| 5 | 1 task: Main app visibility | `visual-engineering` |
| 6 | 1 task: Cleanup behavior | `quick` |
| Final | 3 parallel verification tasks | `oracle`, `unspecified-high`, `deep` |

---

## TODOs

- [x] 1. Add `enableQuickAssistantHistory` setting to Redux settings slice

  **What to do**:
  - Add `enableQuickAssistantHistory: boolean` to `Settings` interface in `src/renderer/src/store/settings.ts`
  - Add to `initialState` with default value `true`
  - No additional reducers needed (use `setSetting` pattern)
  - Add i18n keys for setting label in `src/renderer/src/i18n/locales/en-US.json` and `zh-CN.json`
  
  **Must NOT do**:
  - Do NOT create new reducers (use existing `setSetting`)
  - Do NOT modify other settings
  - Do NOT skip i18n

  **Recommended Agent Profile**:
  - **Category**: `quick` - Simple, focused change to single file
  - **Skills**: []
  - **Skills Evaluated but Omitted**: None needed

  **Parallelization**:
  - **Can Run In Parallel**: NO - Sequential commit, foundation for others
  - **Blocks**: Tasks 2, 3, 4, 5, 6
  - **Blocked By**: None

  **References**:
  - `src/renderer/src/store/settings.ts` - Follow pattern of `enableDataCollection` or similar boolean settings
  - `src/renderer/src/i18n/locales/en-US.json` - Add translation keys
  - `src/renderer/src/i18n/locales/zh-CN.json` - Add translation keys

  **Acceptance Criteria**:
  - [ ] Setting exists in Redux state with default `true`
  - [ ] i18n keys added for EN and CN
  - [ ] `pnpm i18n:check` passes
  - [ ] TypeScript compiles without errors

  **QA Scenarios**:
  ```
  Scenario: Setting default value
    Tool: Bash (curl + jq alternative: read file + grep)
    Preconditions: Clean build
    Steps:
      1. Read src/renderer/src/store/settings.ts
      2. Verify enableQuickAssistantHistory: true in initialState
    Expected Result: Default value is true
    Evidence: .sisyphus/evidence/task-1-default-value.txt

  Scenario: i18n keys exist
    Tool: Bash (grep)
    Preconditions: Task complete
    Steps:
      1. grep -n "quickAssistantHistory" src/renderer/src/i18n/locales/en-US.json
      2. grep -n "quickAssistantHistory" src/renderer/src/i18n/locales/zh-CN.json
    Expected Result: Keys found in both files
    Evidence: .sisyphus/evidence/task-1-i18n-keys.txt
  ```

  **Commit**: YES
  - Message: `feat(settings): add enableQuickAssistantHistory setting`
  - Files: `src/renderer/src/store/settings.ts`, `src/renderer/src/i18n/locales/en-US.json`, `src/renderer/src/i18n/locales/zh-CN.json`
  - Pre-commit: `pnpm i18n:check && pnpm typecheck`

- [x] 2. Add toggle UI in Settings page for Quick Assistant section

  **What to do**:
  - Add Switch toggle in Settings → Quick Assistant section
  - Use `useSettings()` hook to read/write setting
  - Use i18n keys from Task 1 for label
  - Follow existing Switch pattern in settings
  
  **Must NOT do**:
  - Do NOT add to wrong section
  - Do NOT hardcode strings (use i18n)
  - Do NOT modify other settings

  **Recommended Agent Profile**:
  - **Category**: `quick` - UI component addition
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO - Depends on Task 1 (i18n keys)
  - **Blocks**: None (UI-only)
  - **Blocked By**: Task 1

  **References**:
  - `src/renderer/src/pages/settings/QuickAssistantSettings.tsx` - Add toggle here
  - `src/renderer/src/hooks/useSettings.ts` - Use this hook
  - Look for existing Switch usage in settings pages

  **Acceptance Criteria**:
  - [ ] Toggle appears in Quick Assistant settings
  - [ ] Toggle state persists across app restarts
  - [ ] Label uses i18n
  - [ ] Visual matches existing settings

  **QA Scenarios**:
  ```
  Scenario: Toggle appears and works
    Tool: Playwright
    Preconditions: App running, Task 1 complete
    Steps:
      1. Navigate to Settings
      2. Click Quick Assistant section
      3. Screenshot: verify toggle visible with label
      4. Click toggle, verify state changes
      5. Reload app, verify state persists
    Expected Result: Toggle visible, interactive, persistent
    Evidence: .sisyphus/evidence/task-2-toggle-ui.png
  ```

  **Commit**: YES
  - Message: `feat(settings): add Quick Assistant history toggle UI`
  - Files: `src/renderer/src/pages/settings/QuickAssistantSettings.tsx`
  - Pre-commit: `pnpm typecheck`

- [ ] 3. Create default "Quick Chats" assistant factory function

  **What to do**:
  - Add `getQuickChatsAssistant()` function in `AssistantService.ts`
  - Returns existing assistant or creates new one lazily
  - Assistant properties:
    - id: 'quick-chats' (constant)
    - name: 'Quick Chats' (i18n)
    - type: 'system'
    - model: default model from settings
    - Empty prompt (direct model usage)
  - Use Redux `addAssistant` action if creating
  - Check existence via Redux selector
  
  **Must NOT do**:
  - Do NOT create on app startup (lazy only)
  - Do NOT modify existing assistants
  - Do NOT use random ID (must be constant)

  **Recommended Agent Profile**:
  - **Category**: `quick` - Service function
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO - Needed by Task 4
  - **Blocks**: Task 4, Task 5
  - **Blocked By**: None (standalone service)

  **References**:
  - `src/renderer/src/services/AssistantService.ts` - Add function here
  - `src/renderer/src/store/assistants.ts` - Use `addAssistant` action
    - Look at `getDefaultAssistant()` pattern
  - `src/renderer/src/types/index.ts` - Assistant type definition

  **Acceptance Criteria**:
  - [ ] Function exists and is idempotent
  - [ ] Returns assistant with correct properties
  - [ ] Creates assistant only on first call
  - [ ] Uses constant ID 'quick-chats'

  **QA Scenarios**:
  ```
  Scenario: Assistant created on first call
    Tool: Bash (node REPL with app imports)
    Preconditions: Clean state
    Steps:
      1. Call getQuickChatsAssistant() in test
      2. Verify assistant returned with id='quick-chats'
      3. Check Redux state: assistant exists
      4. Call again, verify same assistant (no duplicate)
    Expected Result: Created once, returned consistently
    Evidence: .sisyphus/evidence/task-3-assistant-creation.txt
  ```

  **Commit**: YES
  - Message: `feat(assistant): add QuickChats default assistant factory`
  - Files: `src/renderer/src/services/AssistantService.ts`
  - Pre-commit: `pnpm test:renderer` (if tests exist for AssistantService)

- [ ] 4. Modify mini window HomeWindow to create topic on first message

  **What to do**:
  - Import `getQuickChatsAssistant` from Task 3
  - In `HomeWindow.tsx`, track if topic created for current session
  - On first user message:
    1. Check `enableQuickAssistantHistory` setting
    2. If ON: Get/create Quick Chats assistant
    3. Create new topic via `getDefaultTopic(assistantId)`
    4. Store topic ID in ref/state for session
    5. Update topic name with first 30 chars of user message
  - Topic persists across messages in same session
  
  **Must NOT do**:
  - Do NOT create topic if setting is OFF
  - Do NOT create multiple topics per session
  - Do NOT modify existing topics

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high` - Complex integration
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO - Depends on Task 3
  - **Blocks**: Task 5
  - **Blocked By**: Task 1, Task 3

  **References**:
  - `src/renderer/src/windows/mini/home/HomeWindow.tsx` - Main modification
    - Line ~70: `currentTopic` ref usage
    - Line ~220-453: Message sending flow
  - `src/renderer/src/services/AssistantService.ts` - `getDefaultTopic()` function
  - `src/renderer/src/store/assistants.ts` - `addTopic` action

  **Acceptance Criteria**:
  - [ ] Topic created only when setting ON
  - [ ] One topic per mini window session
  - [ ] Topic linked to Quick Chats assistant
  - [ ] Topic name set from first message

  **QA Scenarios**:
  ```
  Scenario: Topic created on first message
    Tool: Playwright + IndexedDB query
    Preconditions: Setting ON, mini window closed
    Steps:
      1. Open mini window
      2. Type "Hello world test message"
      3. Send message
      4. Query IndexedDB: verify topic exists with name "Hello world test..."
      5. Verify topic.assistantId = 'quick-chats'
    Expected Result: Topic created with correct name and assistant
    Evidence: .sisyphus/evidence/task-4-topic-creation.png + db-query.txt
  ```

  **Commit**: YES
  - Message: `feat(mini-window): create topic on first message`
  - Files: `src/renderer/src/windows/mini/home/HomeWindow.tsx`
  - Pre-commit: `pnpm typecheck`

- [ ] 5. Persist messages to IndexedDB via dbService

  **What to do**:
  - After message stream completes in HomeWindow:
    1. Check if setting ON and topic exists
    2. Import `dbService` from `@renderer/services/db`
    3. Call `dbService.appendMessage(topicId, message, blocks)`
    4. Call `dbService.updateBlocks(blocks)` for message blocks
  - Handle both user and assistant messages
  - Error handling: log warning if persistence fails (don't break UX)
  
  **Must NOT do**:
  - Do NOT persist if setting OFF
  - Do NOT persist partial messages (wait for stream complete)
  - Do NOT use Redux persistence (blacklisted)
  - Do NOT block UI on persistence

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high` - Complex integration with external service
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO - Depends on Task 4
  - **Blocks**: Task 6
  - **Blocked By**: Task 4

  **References**:
  - `src/renderer/src/windows/mini/home/HomeWindow.tsx` - Line ~293: `fetchChatCompletion` callback
    - `onChunkReceived` callback - don't persist here (streaming)
    - After stream completes (check existing completion handling)
  - `src/renderer/src/services/db/DbService.ts` - `appendMessage()` method
  - `src/renderer/src/services/db/DexieMessageDataSource.ts` - Implementation reference

  **Acceptance Criteria**:
  - [ ] Messages persisted after stream completes
  - [ ] Both user and assistant messages saved
  - [ ] Message blocks saved correctly
  - [ ] No persistence when setting OFF
  - [ ] Graceful handling of persistence errors

  **QA Scenarios**:
  ```
  Scenario: Message persisted after completion
    Tool: Playwright + IndexedDB query
    Preconditions: Setting ON, topic created
    Steps:
      1. Send message "Test persistence"
      2. Wait for assistant response to complete
      3. Query IndexedDB topic.messages
      4. Verify user message and assistant response exist
      5. Verify message blocks saved
    Expected Result: Both messages in IndexedDB
    Evidence: .sisyphus/evidence/task-5-message-persist.png + db-query.txt

  Scenario: No persistence when setting OFF
    Tool: Playwright + IndexedDB query
    Preconditions: Setting OFF
    Steps:
      1. Disable setting
      2. Open mini window, send message
      3. Wait for completion
      4. Query IndexedDB for new topics
    Expected Result: No new topics or messages
    Evidence: .sisyphus/evidence/task-5-setting-off.txt
  ```

  **Commit**: YES
  - Message: `feat(mini-window): persist messages to IndexedDB`
  - Files: `src/renderer/src/windows/mini/home/HomeWindow.tsx`
  - Pre-commit: `pnpm typecheck`

- [ ] 6. Update cleanup behavior to preserve messages when setting ON

  **What to do**:
  - In HomeWindow cleanup (line ~474-479):
    1. Check `enableQuickAssistantHistory` setting
    2. If ON: Skip `clearTopicMessages()` call
    3. If OFF: Keep existing behavior (clear messages)
  - Also check window blur handler
  - Ensure topic ref is still reset for next session
  
  **Must NOT do**:
  - Do NOT preserve messages when setting OFF
  - Do NOT skip other cleanup (just the message clearing)

  **Recommended Agent Profile**:
  - **Category**: `quick` - Simple conditional logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO - Depends on Task 5
  - **Blocks**: Final verification
  - **Blocked By**: Task 5

  **References**:
  - `src/renderer/src/windows/mini/home/HomeWindow.tsx` - Line ~474-479: cleanup code
    - Look for `clearTopicMessages` call
    - Also check ESC key handler

  **Acceptance Criteria**:
  - [ ] Messages preserved when setting ON and window closes
  - [ ] Messages cleared when setting OFF
  - [ ] Topic properly reset for next session

  **QA Scenarios**:
  ```
  Scenario: Messages persist after close when setting ON
    Tool: Playwright + IndexedDB query
    Preconditions: Setting ON, message sent and completed
    Steps:
      1. Send message in mini window
      2. Press ESC to close
      3. Query IndexedDB: verify messages still exist
      4. Reopen mini window
      5. Verify new topic created (fresh session)
    Expected Result: Old messages persist, new session starts
    Evidence: .sisyphus/evidence/task-6-persist-after-close.png

  Scenario: Messages cleared when setting OFF
    Tool: Playwright + IndexedDB query
    Preconditions: Setting OFF
    Steps:
      1. Send message in mini window
      2. Press ESC to close
      3. Query IndexedDB: verify no persistence
    Expected Result: No persistence (existing behavior)
    Evidence: .sisyphus/evidence/task-6-cleared-when-off.txt
  ```

  **Commit**: YES
  - Message: `feat(mini-window): preserve messages on close when enabled`
  - Files: `src/renderer/src/windows/mini/home/HomeWindow.tsx`
  - Pre-commit: `pnpm typecheck`

---

## Final Verification Wave

> 3 review agents run in PARALLEL. ALL must APPROVE. Present consolidated results to user and get explicit "okay" before completing.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, query IndexedDB). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `pnpm build:check` (lint + test + typecheck). Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop patterns.
  Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **End-to-End QA** — `unspecified-high` (+ `playwright` skill)
  Start from clean state. Execute full user flow:
  1. Enable setting
  2. Open mini window
  3. Send message
  4. Close mini window
  5. Open main app
  6. Navigate to Quick Chats
  7. Verify message visible
  Save to `.sisyphus/evidence/final-qa/`.
  Output: `E2E Flow [PASS/FAIL] | Steps [N/N] | VERDICT`

-> Present results -> Get explicit user okay

---

## Commit Strategy

- **1**: `feat(settings): add enableQuickAssistantHistory setting` — settings.ts, i18n files, pnpm i18n:check
- **2**: `feat(settings): add Quick Assistant history toggle UI` — QuickAssistantSettings.tsx, pnpm typecheck
- **3**: `feat(assistant): add QuickChats default assistant factory` — AssistantService.ts, test if exists
- **4**: `feat(mini-window): create topic on first message` — HomeWindow.tsx, pnpm typecheck
- **5**: `feat(mini-window): persist messages to IndexedDB` — HomeWindow.tsx, pnpm typecheck
- **6**: `feat(mini-window): preserve messages on close when enabled` — HomeWindow.tsx, pnpm typecheck

---

## Success Criteria

### Verification Commands
```bash
# Build and test
pnpm build:check

# TypeScript check
pnpm typecheck

# i18n validation
pnpm i18n:check

# E2E test (if applicable)
pnpm test:e2e
```

### Final Checklist
- [ ] Setting toggle visible and functional
- [ ] i18n keys present in EN and CN
- [ ] Quick Chats assistant created on first use
- [ ] Topics created for each mini window session
- [ ] Messages persisted to IndexedDB
- [ ] Messages viewable in main app under Quick Chats
- [ ] Behavior correct when toggle ON vs OFF
- [ ] No Redux blacklist modifications
- [ ] No IndexedDB schema changes
- [ ] All tests pass
- [ ] No TypeScript errors
- [ ] No lint errors

### Evidence Required
- [ ] `.sisyphus/evidence/task-1-default-value.txt`
- [ ] `.sisyphus/evidence/task-1-i18n-keys.txt`
- [ ] `.sisyphus/evidence/task-2-toggle-ui.png`
- [ ] `.sisyphus/evidence/task-3-assistant-creation.txt`
- [ ] `.sisyphus/evidence/task-4-topic-creation.png`
- [ ] `.sisyphus/evidence/task-4-topic-creation-db-query.txt`
- [ ] `.sisyphus/evidence/task-5-message-persist.png`
- [ ] `.sisyphus/evidence/task-5-setting-off.txt`
- [ ] `.sisyphus/evidence/task-6-persist-after-close.png`
- [ ] `.sisyphus/evidence/final-qa/e2e-flow.png`

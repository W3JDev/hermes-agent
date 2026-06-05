import { atom } from 'nanostores'

import type { DesktopLlmProviderWarning } from '@/global'

// Latched copy of the desktop's LLM provider reachability warning, kept in
// sync via the hermes:llm-provider-warning IPC event. `null` means either
// the provider is reachable or the user dismissed the banner.
export const $llmProviderWarning = atom<DesktopLlmProviderWarning | null>(null)

export function setLlmProviderWarning(warning: DesktopLlmProviderWarning | null) {
  $llmProviderWarning.set(warning)
}

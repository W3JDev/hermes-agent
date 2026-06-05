import { useStore } from '@nanostores/react'
import { useCallback, useState } from 'react'

import { InlineNotice } from '@/components/notifications'
import { Codicon } from '@/components/ui/codicon'
import { $llmProviderWarning, setLlmProviderWarning } from '@/store/llm-provider-warning'
import { cn } from '@/lib/utils'

// Surfaces a non-blocking banner at the top of the chat area when the desktop
// has detected that the configured LLM provider is unreachable. Two action
// affordances:
//
//   1. "Check again" -- triggers a fresh probe via the IPC bridge and
//      dismisses the banner if the provider has come back online.
//   2. "Dismiss" -- user has acknowledged the warning; we clear the local
//      state and the latched main-process copy. A new probe will re-fire
//      on the next connection reset (apply / restart).
export function LlmProviderBanner() {
  const warning = useStore($llmProviderWarning)
  const [busy, setBusy] = useState<'reprobe' | 'dismiss' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reprobe = useCallback(async () => {
    const desktop = window.hermesDesktop
    if (!desktop) return
    setBusy('reprobe')
    setError(null)
    try {
      const result = await desktop.reprobeLlmProvider()
      setLlmProviderWarning(result.warning ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }, [])

  const dismiss = useCallback(async () => {
    const desktop = window.hermesDesktop
    if (!desktop) {
      setLlmProviderWarning(null)
      return
    }
    setBusy('dismiss')
    setError(null)
    try {
      await desktop.dismissLlmProviderWarning()
      setLlmProviderWarning(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }, [])

  if (!warning) return null

  const providerLabel = warning.provider
    ? `Provider "${warning.provider}" is unreachable`
    : 'LLM provider is unreachable'

  return (
    <div
      className={cn(
        'mx-auto w-full max-w-3xl px-4 pt-2',
        'pointer-events-auto'
      )}
      role="status"
    >
      <InlineNotice
        className="rounded-xl border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100"
        kind="warning"
        title={providerLabel}
      >
        <div className="space-y-2">
          <p className="text-xs leading-relaxed">{warning.hint}</p>
          {error && (
            <p className="text-[0.7rem] text-destructive/90">
              {error}
            </p>
          )}
          <p className="font-mono text-[0.7rem] text-(--ui-text-tertiary)">
            endpoint: {warning.baseUrl}
            {' · '}
            reason: {warning.reason}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[0.7rem] font-medium text-amber-900 hover:bg-amber-500/25 disabled:opacity-50',
                'dark:text-amber-100'
              )}
              disabled={busy !== null}
              onClick={() => void reprobe()}
              type="button"
            >
              <Codicon
                className={busy === 'reprobe' ? 'animate-spin' : undefined}
                name={busy === 'reprobe' ? 'loading' : 'refresh'}
                size="0.75rem"
              />
              Check again
            </button>
            <button
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-[0.7rem] font-medium text-(--ui-text-secondary) hover:bg-(--ui-control-hover-background) hover:text-foreground disabled:opacity-50'
              )}
              disabled={busy !== null}
              onClick={() => void dismiss()}
              type="button"
            >
              <Codicon name="close" size="0.75rem" />
              Dismiss
            </button>
          </div>
        </div>
      </InlineNotice>
    </div>
  )
}

import { Check, Loader2, X } from 'lucide-react'

import { Button } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'

import { useTranslation } from '#common/ui/hooks/use_translation'

export type PayButtonState = 'idle' | 'processing' | 'paid' | 'failed'

interface PayButtonProps {
  state: PayButtonState
  label: string
  disabled: boolean
  // What the button answers once done or refused; a payment by default.
  doneLabel?: string
  failedLabel?: string
}

// The submit button, which also answers: green with a check once paid, red while refused.
export function PayButton({ state, label, disabled, doneLabel, failedLabel }: PayButtonProps) {
  const { t } = useTranslation()

  return (
    <Button
      type="submit"
      size="lg"
      disabled={disabled || state !== 'idle'}
      // Keyed by state so the icon's entrance replays on every change.
      key={state}
      className={cn(
        'transition-colors duration-300 disabled:opacity-100',
        state === 'paid' && 'bg-emerald-600 text-white',
        state === 'failed' && 'bg-destructive text-white'
      )}
    >
      {state === 'processing' && <Loader2 className="animate-spin" />}
      {state === 'paid' && <Check className="animate-in zoom-in-50 duration-300" />}
      {state === 'failed' && <X className="animate-in zoom-in-50 duration-300" />}
      {state === 'paid'
        ? (doneLabel ?? t('payments.checkout.accepted'))
        : state === 'failed'
          ? (failedLabel ?? t('payments.checkout.refused'))
          : label}
    </Button>
  )
}

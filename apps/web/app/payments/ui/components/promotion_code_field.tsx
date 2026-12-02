import { useCheckout } from '@stripe/react-stripe-js/checkout'
import { TicketPercent, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { Button } from '@workspace/ui/components/button'
import { Field, FieldLabel } from '@workspace/ui/components/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@workspace/ui/components/input-group'

import { useTranslation } from '#common/ui/hooks/use_translation'

// Stripe's promotion codes, applied to the open checkout; typing another replaces it.
export function PromotionCodeField() {
  const { t } = useTranslation()
  const checkoutState = useCheckout()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)

  if (checkoutState.type !== 'success') return null
  const { checkout } = checkoutState
  const applied = checkout.discountAmounts?.find((discount) => discount.promotionCode)

  const apply = async (event: FormEvent) => {
    event.preventDefault()
    setProcessing(true)
    setError(null)
    const result = await checkout.applyPromotionCode(code.trim())
    setProcessing(false)
    if (result.type === 'error') setError(result.error.message)
    else setCode('')
  }

  const remove = async () => {
    setProcessing(true)
    await checkout.removePromotionCode()
    setProcessing(false)
  }

  return (
    <form onSubmit={apply} className="flex flex-col gap-3">
      {applied && (
        <div className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3 text-sm">
          <span className="text-muted-foreground">
            {t('payments.checkout.promotion.row', { code: applied.promotionCode })}
          </span>
          <span className="flex items-center gap-2">
            <span className="font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
              −{applied.amount}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              disabled={processing}
              aria-label={t('payments.checkout.promotion.remove')}
              onClick={() => void remove()}
            >
              <X size={14} />
            </Button>
          </span>
        </div>
      )}
      <Field>
        <FieldLabel htmlFor="promotion-code">{t('payments.checkout.promotion.label')}</FieldLabel>
        <InputGroup className="h-11 pr-2.5">
          <InputGroupAddon>
            <TicketPercent />
          </InputGroupAddon>
          <InputGroupInput
            id="promotion-code"
            className="uppercase placeholder:normal-case"
            autoComplete="off"
            autoCapitalize="characters"
            placeholder={t('payments.checkout.promotion.placeholder')}
            value={code}
            aria-invalid={Boolean(error)}
            onChange={(event) => setCode(event.target.value)}
          />
          <InputGroupAddon align="inline-end" className="ml-2">
            {/* Sized here: InputGroupButton doesn't pass its size on, so Button's 52px default would apply. */}
            <InputGroupButton
              type="submit"
              variant="default"
              className="h-8 min-h-0 rounded-full px-4 text-xs"
              disabled={processing || code.trim() === ''}
            >
              {t('payments.checkout.promotion.apply')}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </Field>
    </form>
  )
}

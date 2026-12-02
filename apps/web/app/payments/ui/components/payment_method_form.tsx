import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { useState, type FormEvent } from 'react'

import { useTranslation } from '#common/ui/hooks/use_translation'
import { PayButton, type PayButtonState } from '#payments/ui/components/pay_button'

// How long the green / red answer stays on the button before moving on.
const SAVED_FEEDBACK_MS = 900
const REFUSED_FEEDBACK_MS = 4000

interface PaymentMethodFormProps {
  // Where the confirmed SetupIntent is settled, redirect-based methods included.
  returnUrl: string
  // Called with the confirmed SetupIntent's id once Stripe accepted the method.
  onSaved: (setupIntentId: string) => void
}

// Stripe's Payment Element in setup mode, mounted under `Elements`.
export function PaymentMethodForm({ returnUrl, onSaved }: PaymentMethodFormProps) {
  const { t } = useTranslation()
  const stripe = useStripe()
  const elements = useElements()
  const [state, setState] = useState<PayButtonState>('idle')
  const [error, setError] = useState<string | null>(null)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!stripe || !elements) return
    setState('processing')
    setError(null)

    const result = await stripe.confirmSetup({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: returnUrl },
    })

    if (result.error) {
      setState('failed')
      setError(result.error.message ?? null)
      setTimeout(() => setState('idle'), REFUSED_FEEDBACK_MS)
    } else {
      setState('paid')
      setTimeout(() => onSaved(result.setupIntent.id), SAVED_FEEDBACK_MS)
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <PaymentElement
        options={{
          layout: { type: 'accordion', defaultCollapsed: false },
          paymentMethodOrder: ['card'],
          wallets: { applePay: 'never', googlePay: 'never', link: 'never' },
        }}
      />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <PayButton
        state={state}
        label={t('payments.payment_method.save')}
        doneLabel={t('payments.payment_method.saved')}
        failedLabel={t('payments.payment_method.refused')}
        disabled={!stripe || !elements}
      />
    </form>
  )
}

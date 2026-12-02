import { useState, type FormEvent } from 'react'
import {
  ExpressCheckoutElement,
  PaymentElement,
  useCheckout,
} from '@stripe/react-stripe-js/checkout'
import type { StripeExpressCheckoutElementConfirmEvent } from '@stripe/stripe-js'
import { Loader2 } from 'lucide-react'

import { useTranslation } from '#common/ui/hooks/use_translation'
import { PayButton, type PayButtonState } from '#payments/ui/components/pay_button'

// How long the green / red answer stays on the button before moving on.
const PAID_FEEDBACK_MS = 900
const REFUSED_FEEDBACK_MS = 4000

interface CheckoutFormProps {
  // e.g. "S'abonner · 9 € / mois".
  payLabel: string
  // Methods offered below the wallets, in this order.
  paymentMethodOrder: string[]
  // Called once Stripe accepted the payment; the page then reloads its settled state.
  onPaid: () => void
}

// Our own form around Stripe's Payment Element, mounted under `CheckoutElementsProvider`.
export function CheckoutForm({ payLabel, paymentMethodOrder, onPaid }: CheckoutFormProps) {
  const { t } = useTranslation()
  const checkoutState = useCheckout()
  const [state, setState] = useState<PayButtonState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [hasWallet, setHasWallet] = useState(false)

  if (checkoutState.type === 'loading') {
    return <Loader2 className="mx-auto my-16 size-6 animate-spin text-muted-foreground" />
  }
  if (checkoutState.type === 'error') {
    return <p className="text-destructive">{checkoutState.error.message}</p>
  }

  const { checkout } = checkoutState

  const confirm = async (
    expressCheckoutConfirmEvent?: StripeExpressCheckoutElementConfirmEvent
  ) => {
    setState('processing')
    setError(null)

    // Cards and wallets settle in place; redirecting methods come back through the return URL.
    const result = await checkout.confirm({ redirect: 'if_required', expressCheckoutConfirmEvent })

    if (result.type === 'error') {
      setState('failed')
      setError(result.error.message)
      setTimeout(() => setState('idle'), REFUSED_FEEDBACK_MS)
    } else {
      setState('paid')
      setTimeout(onPaid, PAID_FEEDBACK_MS)
    }
  }

  const pay = (event: FormEvent) => {
    event.preventDefault()
    void confirm()
  }

  return (
    <form onSubmit={pay} className="flex flex-col gap-6">
      {/* The device's wallet on top as a one-tap button; renders nothing where none is set up. */}
      <ExpressCheckoutElement
        options={{
          buttonHeight: 48,
          buttonTheme: undefined,
          buttonType: undefined,
          layout: { maxColumns: 2, maxRows: 1 },
          paymentMethodOrder: ['apple_pay', 'google_pay'],
          // `always`: offered on computers too, even before a card is saved in the browser.
          paymentMethods: {
            applePay: 'always',
            googlePay: 'always',
            link: 'never',
            paypal: 'never',
          },
        }}
        onReady={(event) => setHasWallet(!!event.availablePaymentMethods)}
        onConfirm={(event) => void confirm(event)}
      />

      {hasWallet && (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {t('payments.checkout.or')}
          <span className="h-px flex-1 bg-border" />
        </div>
      )}

      {/* The first method already unfolded; the wallets already sit above. */}
      <PaymentElement
        options={{
          layout: { type: 'accordion', defaultCollapsed: false },
          paymentMethodOrder,
          wallets: { applePay: 'never', googlePay: 'never', link: 'never' },
        }}
      />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <PayButton state={state} label={payLabel} disabled={!checkout.canConfirm} />
    </form>
  )
}

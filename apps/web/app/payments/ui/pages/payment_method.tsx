import { router } from '@inertiajs/react'
import { Elements } from '@stripe/react-stripe-js'
import { loadStripe, type StripeElementLocale } from '@stripe/stripe-js'
import { ArrowLeft } from 'lucide-react'
import { useMemo } from 'react'

import { Button } from '@workspace/ui/components/button'
import { Toaster } from '@workspace/ui/components/sonner'

import { urlFor } from '~/app/client'

import Seo from '#common/ui/components/seo'
import useFlashToasts from '#common/ui/hooks/use_flash_toasts'
import { useTranslation } from '#common/ui/hooks/use_translation'

import type { InertiaProps } from '#core/ui/types'
import { PaymentMethodForm } from '#payments/ui/components/payment_method_form'
import { STRIPE_APPEARANCE_OPTIONS } from '#payments/ui/constants/stripe_appearance'

type PageProps = InertiaProps<{
  setup: { clientSecret: string; publishableKey: string }
  returnUrl: string
}>

// Replaces the subscription's payment method in place, laid out like the checkout.
export default function PaymentMethodPage({ setup, returnUrl }: PageProps) {
  const { t, language } = useTranslation()
  useFlashToasts()

  // Once per key: Stripe.js must not be loaded again on every render.
  const stripe = useMemo(
    () => loadStripe(setup.publishableKey, { locale: language as StripeElementLocale }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setup.publishableKey]
  )

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Seo
        title={t('payments.payment_method.title')}
        description={t('payments.payment_method.hint')}
      />
      <Toaster />

      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-8">
        <Button variant="ghost" size="sm" asChild>
          <a href={urlFor('billing.show')}>
            <ArrowLeft size={16} />
            {t('payments.checkout.back')}
          </a>
        </Button>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
        <section aria-label={t('payments.payment_method.title')} className="order-2 lg:order-1">
          {/* A new secret on every visit: Stripe's provider can't swap its secret. */}
          <Elements
            key={setup.clientSecret}
            stripe={stripe}
            options={{ clientSecret: setup.clientSecret, ...STRIPE_APPEARANCE_OPTIONS }}
          >
            <PaymentMethodForm
              returnUrl={returnUrl}
              onSaved={(id) =>
                router.visit(urlFor('billing.payment_method.edit', {}, { qs: { setup_intent: id } }))
              }
            />
          </Elements>
        </section>

        <aside className="order-1 flex flex-col gap-3 lg:sticky lg:top-8 lg:order-2 lg:self-start">
          <h1 className="text-[28px] leading-[36px] font-semibold tracking-tight">
            {t('payments.payment_method.title')}
          </h1>
          <p className="text-muted-foreground">{t('payments.payment_method.hint')}</p>
        </aside>
      </main>
    </div>
  )
}

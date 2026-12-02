import { router } from '@inertiajs/react'
import { CheckoutElementsProvider } from '@stripe/react-stripe-js/checkout'
import { loadStripe, type StripeElementLocale } from '@stripe/stripe-js'
import { ArrowLeft } from 'lucide-react'
import { useCallback, useMemo } from 'react'

import { Button } from '@workspace/ui/components/button'

import { urlFor } from '~/app/client'

import Seo from '#common/ui/components/seo'
import { useTranslation } from '#common/ui/hooks/use_translation'

import type { InertiaProps } from '#core/ui/types'
import { CheckoutForm } from '#payments/ui/components/checkout_form'
import { PromotionCodeField } from '#payments/ui/components/promotion_code_field'
import { STRIPE_ELEMENTS_OPTIONS } from '#payments/ui/constants/stripe_appearance'
import { formatPrice } from '#payments/ui/utils/format_price'
import type { Data } from '@generated/data'

type PageProps = InertiaProps<{
  plan: Data.Payments.Plan.Variants['forBilling'] | null
  checkout: { clientSecret: string; publishableKey: string }
}>

// Pays a plan in place; also where redirect-based methods return.
export default function CheckoutPage({ plan, checkout }: PageProps) {
  const { t, language } = useTranslation()

  // Once per key: Stripe.js must not be loaded again on every render.
  const stripe = useMemo(
    () => loadStripe(checkout.publishableKey, { locale: language as StripeElementLocale }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [checkout.publishableKey]
  )
  // The server sees the checkout complete and sends the payer on to their billing page.
  const reload = useCallback(() => router.reload(), [])
  const price = plan ? formatPrice(t, language, plan) : null

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Seo title={t('payments.checkout.title')} description={plan?.description ?? ''} />

      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-8">
        <Button variant="ghost" size="sm" asChild>
          <a href={urlFor('billing.show')}>
            <ArrowLeft size={16} />
            {t('payments.checkout.back')}
          </a>
        </Button>
      </header>

      <CheckoutElementsProvider
        stripe={stripe}
        options={{ clientSecret: checkout.clientSecret, elementsOptions: STRIPE_ELEMENTS_OPTIONS }}
      >
        <main className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
          <section aria-label={t('payments.checkout.title')} className="order-2 lg:order-1">
            <CheckoutForm
              payLabel={
                price
                  ? t('payments.checkout.subscribe', { price })
                  : t('payments.billing.subscribe')
              }
              paymentMethodOrder={['card']}
              onPaid={reload}
            />
          </section>

          {/* The recap stays in view while the form scrolls; on phones it comes first. */}
          <aside className="order-1 flex flex-col gap-6 lg:sticky lg:top-8 lg:order-2 lg:self-start">
            <div className="flex flex-col gap-3">
              <h1 className="text-[28px] leading-[36px] font-semibold tracking-tight">
                {t('payments.checkout.heading')}
              </h1>
              <p className="text-muted-foreground">{t('payments.checkout.hint')}</p>
            </div>
            {plan && (
              <dl className="divide-y rounded-xl bg-muted text-sm">
                <div className="flex flex-col gap-1 px-4 py-3">
                  <dt className="text-muted-foreground">{t('payments.checkout.recap.what')}</dt>
                  <dd className="font-medium">{plan.name}</dd>
                  {plan.description && (
                    <dd className="text-muted-foreground">{plan.description}</dd>
                  )}
                </div>
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">{t('payments.checkout.recap.price')}</dt>
                  <dd className="font-medium tabular-nums">{price}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">
                    {t('payments.checkout.recap.first_charge')}
                  </dt>
                  <dd className="font-medium">{t('payments.checkout.recap.today')}</dd>
                </div>
              </dl>
            )}
            <PromotionCodeField />
          </aside>
        </main>
      </CheckoutElementsProvider>
    </div>
  )
}

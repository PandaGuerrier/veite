import { router } from '@inertiajs/react'
import { Check, CreditCard, ExternalLink, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { toast } from '@workspace/ui/hooks/use-toast'
import { cn } from '@workspace/ui/lib/utils'

import { urlFor } from '~/app/client'

import AdminLayout from '#common/ui/components/admin_layout'
import { ConfirmDialog } from '#common/ui/components/confirm_dialog'
import Heading from '#common/ui/components/heading'
import { useTranslation } from '#common/ui/hooks/use_translation'

import type { InertiaProps } from '#core/ui/types'
import { formatPrice } from '#payments/ui/utils/format_price'
import type { InvoiceSummary, PaymentMethodSummary } from '#payments/types/subscription_service'
import type { Data } from '@generated/data'

type Plan = Data.Payments.Plan.Variants['forBilling']

// A subscription Stripe no longer bills: a new checkout is the only way back.
const OVER_STATUSES = ['none', 'canceled', 'incomplete_expired']

type PageProps = InertiaProps<{
  subscription: Data.Payments.Subscription.Variants['forBilling'] | null
  plans: Data.Payments.Plan.Variants['forBilling'][]
  paymentMethod: PaymentMethodSummary | null
  invoices: InvoiceSummary[]
  checkout: string | null
  includedByRole: boolean
}>

export default function BillingPage({
  subscription,
  plans,
  paymentMethod,
  invoices,
  checkout,
  includedByRole,
}: PageProps) {
  const { t, language } = useTranslation()
  const status = subscription?.status ?? 'none'
  const active = subscription?.isActive ?? false
  const live = !OVER_STATUSES.includes(status)
  const [canceling, setCanceling] = useState(false)
  const [switchingTo, setSwitchingTo] = useState<Plan | null>(null)
  const [processing, setProcessing] = useState(false)

  const setCancellation = (cancelAtPeriodEnd: boolean) => {
    setProcessing(true)
    router.put(
      urlFor('billing.cancellation.update'),
      { cancelAtPeriodEnd },
      {
        preserveScroll: true,
        onFinish: () => {
          setProcessing(false)
          setCanceling(false)
        },
      }
    )
  }

  const changePlan = (plan: Plan) => {
    setProcessing(true)
    router.put(
      urlFor('billing.plan.update'),
      { planId: plan.id },
      {
        preserveScroll: true,
        onFinish: () => {
          setProcessing(false)
          setSwitchingTo(null)
        },
      }
    )
  }

  const formatAmount = (cents: number, currency: string) =>
    new Intl.NumberFormat(language, { style: 'currency', currency: currency.toUpperCase() }).format(
      cents / 100
    )

  useEffect(() => {
    if (checkout === 'success') {
      toast(
        active ? t('payments.billing.checkout_success') : t('payments.billing.checkout_pending')
      )
    }
    // Once, on landing back from the checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkout])

  const periodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString(language, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  return (
    <AdminLayout breadcrumbs={[{ label: t('payments.billing.title') }]}>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-4">
        <Heading
          title={t('payments.billing.title')}
          description={t('payments.billing.description')}
        />

        {includedByRole && !active && (
          <p className="rounded-xl bg-muted px-4 py-3 text-sm">
            {t('payments.billing.included_by_role')}
          </p>
        )}

        {status !== 'none' && (
          <section className="flex flex-col gap-6 rounded-2xl border p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">
                    {plans.find((plan) => plan.id === subscription?.planId)?.name ??
                      t('payments.billing.current')}
                  </h2>
                  <Badge variant={active ? 'default' : 'outline'} className="font-normal">
                    {active && subscription?.cancelAtPeriodEnd
                      ? t('payments.billing.canceling')
                      : t(`payments.billing.status.${status}`)}
                  </Badge>
                </div>
                {periodEnd && active && (
                  <p className="text-sm text-muted-foreground">
                    {subscription?.cancelAtPeriodEnd
                      ? t('payments.billing.ends_on', { date: periodEnd })
                      : t('payments.billing.renews_on', { date: periodEnd })}
                  </p>
                )}
                {(status === 'past_due' || status === 'unpaid') && (
                  <p className="text-sm text-destructive">{t('payments.billing.past_due_help')}</p>
                )}
              </div>
              {active &&
                (subscription?.cancelAtPeriodEnd ? (
                  <Button
                    size="sm"
                    disabled={processing}
                    onClick={() => setCancellation(false)}
                  >
                    {t('payments.billing.resume')}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setCanceling(true)}>
                    {t('payments.billing.cancel')}
                  </Button>
                ))}
            </div>

            {live && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6">
                <div className="flex items-center gap-3">
                  <CreditCard size={20} className="text-muted-foreground" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">
                      {paymentMethod
                        ? t('payments.billing.payment_method.summary', {
                            brand: paymentMethod.brand ?? paymentMethod.type,
                            last4: paymentMethod.last4 ?? '',
                          })
                        : t('payments.billing.payment_method.none')}
                    </p>
                    {paymentMethod?.expiry && (
                      <p className="text-xs text-muted-foreground">
                        {t('payments.billing.payment_method.expires', {
                          expiry: paymentMethod.expiry,
                        })}
                      </p>
                    )}
                  </div>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <a href={urlFor('billing.payment_method.edit')}>
                    {t('payments.billing.payment_method.change')}
                  </a>
                </Button>
              </div>
            )}
          </section>
        )}

        {plans.length === 0 ? (
          <p className="rounded-2xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
            {t('payments.billing.no_plans')}
          </p>
        ) : (
          <div
            className={cn(
              'grid gap-4',
              plans.length > 1 && 'md:grid-cols-2',
              plans.length > 2 && 'lg:grid-cols-3'
            )}
          >
            {plans.map((plan) => {
              const current = active && subscription?.planId === plan.id
              return (
                <section
                  key={plan.id}
                  className={cn(
                    'flex flex-col rounded-2xl border p-6',
                    current && 'border-foreground'
                  )}
                >
                  <div className="flex items-center gap-2">
                    {plan.includesAi && <Sparkles size={16} />}
                    <h2 className="font-semibold">{plan.name}</h2>
                    {current && (
                      <Badge variant="default" className="font-normal">
                        {t('payments.billing.current')}
                      </Badge>
                    )}
                  </div>
                  {plan.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                  )}
                  <p className="mt-4 text-2xl font-semibold tracking-tight">
                    {formatPrice(t, language, plan)}
                  </p>

                  <ul className="mt-6 flex-1 space-y-2">
                    {plan.includesAi && (
                      <li className="flex items-center gap-2 text-sm">
                        <Check size={16} className="text-muted-foreground" />
                        {t('payments.billing.includes_ai')}
                      </li>
                    )}
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <Check size={16} className="text-muted-foreground" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {!live && (
                    <Button
                      className="mt-8"
                      onClick={() => router.post(urlFor('billing.checkout'), { planId: plan.id })}
                    >
                      {t('payments.billing.subscribe')}
                    </Button>
                  )}
                  {active && !current && (
                    <Button className="mt-8" variant="outline" onClick={() => setSwitchingTo(plan)}>
                      {t('payments.billing.switch')}
                    </Button>
                  )}
                </section>
              )
            })}
          </div>
        )}

        {invoices.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">{t('payments.billing.invoices.title')}</h2>
            <ul className="divide-y rounded-2xl border">
              {invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-sm"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium">
                      {new Date(invoice.createdAt).toLocaleDateString(language, {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                    {invoice.number && (
                      <p className="text-xs text-muted-foreground">{invoice.number}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge
                      variant={invoice.status === 'paid' ? 'outline' : 'default'}
                      className="font-normal"
                    >
                      {t(`payments.billing.invoices.status.${invoice.status ?? 'open'}`)}
                    </Badge>
                    <span className="font-medium tabular-nums">
                      {formatAmount(invoice.amountCents, invoice.currency)}
                    </span>
                    {(invoice.pdfUrl ?? invoice.url) && (
                      <Button size="sm" variant="ghost" asChild>
                        <a
                          href={(invoice.status === 'open' ? invoice.url : invoice.pdfUrl) ?? invoice.url!}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {invoice.status === 'open'
                            ? t('payments.billing.invoices.pay')
                            : t('payments.billing.invoices.download')}
                          <ExternalLink size={14} />
                        </a>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={canceling}
        onOpenChange={setCanceling}
        title={t('payments.billing.cancel_confirm_title')}
        desc={
          periodEnd
            ? t('payments.billing.cancel_confirm_description', { date: periodEnd })
            : t('payments.billing.cancel_confirm_description_undated')
        }
        // Wider than the default: both labels are long and the buttons don't wrap.
        className="data-[size=default]:sm:max-w-md"
        cancelBtnText={t('payments.billing.keep')}
        confirmText={t('payments.billing.cancel')}
        destructive
        isLoading={processing}
        handleConfirm={() => setCancellation(true)}
      />

      <ConfirmDialog
        open={switchingTo !== null}
        onOpenChange={(open) => !open && setSwitchingTo(null)}
        title={t('payments.billing.switch_confirm_title', { name: switchingTo?.name ?? '' })}
        desc={t('payments.billing.switch_confirm_description', {
          price: switchingTo ? formatPrice(t, language, switchingTo) : '',
        })}
        // Wider than the default: both labels are long and the buttons don't wrap.
        className="data-[size=default]:sm:max-w-md"
        cancelBtnText={t('payments.billing.keep')}
        confirmText={t('payments.billing.switch')}
        isLoading={processing}
        handleConfirm={() => switchingTo && changePlan(switchingTo)}
      />
    </AdminLayout>
  )
}

import type { SimpleTFunction } from '#common/ui/hooks/use_translation'

/** "9 € / mois", from a plan's cents and interval. */
export function formatPrice(
  t: SimpleTFunction,
  language: string,
  plan: { amountCents: number; currency: string; interval: string }
): string {
  return t('payments.billing.price', {
    amount: new Intl.NumberFormat(language, {
      style: 'currency',
      currency: plan.currency.toUpperCase(),
      minimumFractionDigits: plan.amountCents % 100 === 0 ? 0 : 2,
    }).format(plan.amountCents / 100),
    interval: plan.interval,
  })
}

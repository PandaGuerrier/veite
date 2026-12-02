import { Link as PageLink, router, useForm } from '@inertiajs/react'
import { ExternalLink, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '@workspace/ui/components/badge'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { Checkbox } from '@workspace/ui/components/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu'
import { Field, FieldDescription, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { cn } from '@workspace/ui/lib/utils'

import { urlFor } from '~/app/client'

import AdminLayout from '#common/ui/components/admin_layout'
import { ConfirmDialog } from '#common/ui/components/confirm_dialog'
import Heading from '#common/ui/components/heading'
import { useTranslation } from '#common/ui/hooks/use_translation'

import type { InertiaProps } from '#core/ui/types'
import type { SubscriptionFilter } from '#payments/types/subscription_admin_service'
import type { SubscriptionOverview } from '#payments/types/subscription_overview'
import { formatPrice } from '#payments/ui/utils/format_price'
import type { Data } from '@generated/data'

type Row = Data.Payments.Subscription.Variants['forAdminList']
type AdminPlan = Data.Payments.Plan.Variants['forAdmin']

type PageProps = InertiaProps<{
  subscriptions: { data: Row[]; metadata: { total: number; currentPage: number; lastPage: number } }
  overview: SubscriptionOverview
  plans: AdminPlan[]
  q: string | null
  filter: SubscriptionFilter
  stripeDashboardUrl: string
}>

const FILTERS: SubscriptionFilter[] = ['all', 'active', 'canceling', 'past_due', 'canceled']

export default function SubscriptionsAdminPage({
  subscriptions,
  overview,
  plans,
  q,
  filter,
  stripeDashboardUrl,
}: PageProps) {
  const { t, language } = useTranslation()
  const [search, setSearch] = useState(q ?? '')
  const [editingPlan, setEditingPlan] = useState<AdminPlan | 'new' | null>(null)
  const [deletingPlan, setDeletingPlan] = useState<AdminPlan | null>(null)
  const [canceling, setCanceling] = useState<Row | null>(null)
  const { currentPage, lastPage } = subscriptions.metadata

  const money = (cents: number, currency = 'eur') =>
    new Intl.NumberFormat(language, {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100)
  const day = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(language, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '—'

  const visit = (params: { filter?: SubscriptionFilter; q?: string; page?: number }) => {
    const next = { filter, q: search || undefined, ...params }
    const query = new URLSearchParams()
    if (next.filter && next.filter !== 'all') query.set('filter', next.filter)
    if (next.q) query.set('q', next.q)
    if (next.page && next.page > 1) query.set('page', String(next.page))
    return `${urlFor('admin.subscriptions.index')}${query.size ? `?${query}` : ''}`
  }

  const setCancellation = (row: Row, cancelAtPeriodEnd: boolean) =>
    router.put(
      urlFor('admin.subscriptions.cancellation.update', { id: row.id }),
      { cancelAtPeriodEnd },
      { preserveScroll: true, onFinish: () => setCanceling(null) }
    )

  return (
    <AdminLayout breadcrumbs={[{ label: t('payments.admin.title') }]}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-4">
        <Heading title={t('payments.admin.title')} description={t('payments.admin.description')} />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label={t('payments.admin.kpi.active')} value={String(overview.active)} />
          <StatTile
            label={t('payments.admin.kpi.mrr')}
            value={money(overview.mrrCents)}
            hint={t('payments.admin.mrr_help')}
          />
          <StatTile label={t('payments.admin.kpi.canceling')} value={String(overview.canceling)} />
          <StatTile
            label={t('payments.admin.kpi.churned')}
            value={String(overview.canceledLast30Days)}
            hint={
              overview.pastDue
                ? `${t('payments.admin.kpi.past_due')} : ${overview.pastDue}`
                : undefined
            }
          />
        </div>

        <section className="flex flex-col gap-3">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t('payments.admin.plans')}</h2>
              <p className="text-sm text-muted-foreground">{t('payments.admin.plans_help')}</p>
            </div>
            <Button size="sm" onClick={() => setEditingPlan('new')}>
              <Plus size={16} />
              {t('payments.admin.new_plan')}
            </Button>
          </div>

          {plans.length === 0 ? (
            <p className="rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
              {t('payments.admin.no_plans')}
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {plans.map((item) => (
                <Card key={item.id} size="sm" className={cn(!item.isActive && 'opacity-60')}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <CardDescription className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-foreground">{item.name}</span>
                        {!item.isActive && (
                          <Badge variant="outline">{t('payments.admin.inactive')}</Badge>
                        )}
                        {item.includesAi && (
                          <Badge variant="secondary">{t('payments.admin.includes_ai')}</Badge>
                        )}
                      </CardDescription>
                      <CardTitle className="text-2xl font-semibold tabular-nums">
                        {formatPrice(t, language, item)}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {t('payments.admin.plan_subscribers', { count: item.subscribers })}
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Actions">
                          <MoreHorizontal size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditingPlan(item)}>
                          <Pencil size={14} />
                          {t('payments.admin.edit_plan')}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onSelect={() => setDeletingPlan(item)}
                        >
                          <Trash2 size={14} />
                          {t('payments.admin.delete_plan')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
            {FILTERS.map((key) => (
              <PageLink
                key={key}
                href={visit({ filter: key, page: 1 })}
                preserveScroll
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors',
                  filter === key && 'bg-background font-medium text-foreground shadow-xs'
                )}
              >
                {t(`payments.admin.filters.${key}`)}
              </PageLink>
            ))}
          </div>
          <form
            className="relative sm:w-72"
            onSubmit={(e) => {
              e.preventDefault()
              router.visit(visit({ q: search, page: 1 }), { preserveScroll: true })
            }}
          >
            <Search
              size={14}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('payments.admin.search')}
              className="pl-8"
            />
          </form>
        </div>

        <Card className="py-0">
          <CardContent className="px-0">
            {subscriptions.data.length === 0 ? (
              <p className="px-6 py-12 text-center text-sm text-muted-foreground">
                {t('payments.admin.empty')}
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead className="border-b text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3 font-medium">{t('payments.admin.columns.user')}</th>
                    <th className="hidden px-3 py-3 font-medium sm:table-cell">
                      {t('payments.admin.columns.plan')}
                    </th>
                    <th className="px-3 py-3 font-medium">{t('payments.admin.columns.status')}</th>
                    <th className="hidden px-3 py-3 font-medium md:table-cell">
                      {t('payments.admin.columns.period')}
                    </th>
                    <th className="hidden px-3 py-3 font-medium md:table-cell">
                      {t('payments.admin.columns.since')}
                    </th>
                    <th className="w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {subscriptions.data.map((row) => (
                    <tr key={row.id}>
                      <td className="max-w-0 px-6 py-3">
                        <p className="truncate font-medium">
                          {row.user.fullName ?? row.user.email}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{row.user.email}</p>
                      </td>
                      <td className="hidden px-3 py-3 sm:table-cell">{row.plan?.name ?? '—'}</td>
                      <td className="px-3 py-3">
                        <Badge
                          variant={row.isActive && !row.cancelAtPeriodEnd ? 'default' : 'outline'}
                        >
                          {row.isActive && row.cancelAtPeriodEnd
                            ? t('payments.admin.filters.canceling')
                            : t(`payments.billing.status.${row.status}`)}
                        </Badge>
                      </td>
                      <td className="hidden px-3 py-3 text-muted-foreground tabular-nums md:table-cell">
                        {row.currentPeriodEnd
                          ? t(
                              row.cancelAtPeriodEnd || !row.isActive
                                ? 'payments.billing.ends_on'
                                : 'payments.billing.renews_on',
                              { date: day(row.currentPeriodEnd) }
                            )
                          : '—'}
                      </td>
                      <td className="hidden px-3 py-3 text-muted-foreground tabular-nums md:table-cell">
                        {day(row.createdAt)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Actions">
                              <MoreHorizontal size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {row.isActive && !row.cancelAtPeriodEnd && (
                              <DropdownMenuItem onSelect={() => setCanceling(row)}>
                                {t('payments.admin.cancel_at_end')}
                              </DropdownMenuItem>
                            )}
                            {row.isActive && row.cancelAtPeriodEnd && (
                              <DropdownMenuItem onSelect={() => setCancellation(row, false)}>
                                {t('payments.admin.resume')}
                              </DropdownMenuItem>
                            )}
                            {row.isActive && <DropdownMenuSeparator />}
                            <DropdownMenuItem asChild>
                              <a
                                href={`${stripeDashboardUrl}/customers/${row.customerId}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ExternalLink size={14} />
                                {t('payments.admin.open_stripe')}
                              </a>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        {lastPage > 1 && (
          <div className="flex items-center justify-end gap-2 text-sm">
            <span className="text-muted-foreground">
              {t('payments.admin.page_of', { current: currentPage, total: lastPage })}
            </span>
            <PageLink
              href={visit({ page: currentPage - 1 })}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                currentPage <= 1 && 'pointer-events-none opacity-50'
              )}
            >
              {t('payments.admin.previous')}
            </PageLink>
            <PageLink
              href={visit({ page: currentPage + 1 })}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                currentPage >= lastPage && 'pointer-events-none opacity-50'
              )}
            >
              {t('payments.admin.next')}
            </PageLink>
          </div>
        )}
      </div>

      {editingPlan && (
        <PlanDialog
          key={editingPlan === 'new' ? 'new' : editingPlan.id}
          plan={editingPlan === 'new' ? null : editingPlan}
          onClose={() => setEditingPlan(null)}
        />
      )}

      {deletingPlan && (
        <ConfirmDialog
          open={deletingPlan !== null}
          onOpenChange={(open) => !open && setDeletingPlan(null)}
          title={t('payments.admin.delete_plan_title')}
          desc={t('payments.admin.delete_plan_description')}
          confirmText={t('payments.admin.delete_plan')}
          destructive
          handleConfirm={() =>
            router.delete(urlFor('admin.subscriptions.plans.destroy', { id: deletingPlan.id }), {
              preserveScroll: true,
              onFinish: () => setDeletingPlan(null),
            })
          }
        />
      )}

      {canceling && (
        <ConfirmDialog
          open={canceling !== null}
          onOpenChange={(open) => !open && setCanceling(null)}
          title={t('payments.admin.cancel_confirm_title')}
          desc={t('payments.admin.cancel_confirm_description', {
            name: canceling.user.fullName ?? canceling.user.email,
          })}
          confirmText={t('payments.admin.cancel_at_end')}
          destructive
          handleConfirm={() => setCancellation(canceling, true)}
        />
      )}
    </AdminLayout>
  )
}

function PlanDialog({ plan, onClose }: { plan: AdminPlan | null; onClose: () => void }) {
  const { t } = useTranslation()
  const form = useForm({
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    features: plan?.features.join('\n') ?? '',
    amount: plan ? (plan.amountCents / 100).toString() : '',
    interval: plan?.interval ?? 'month',
    includesAi: plan?.includesAi ?? true,
    isActive: plan?.isActive ?? true,
    applyToExisting: false,
  })
  const errors = form.errors as Record<string, string | undefined>
  const amountCents = Math.round(Number(form.data.amount.replace(',', '.')) * 100)
  const repriced =
    plan !== null && (amountCents !== plan.amountCents || form.data.interval !== plan.interval)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            form.transform((data) => ({
              name: data.name,
              description: data.description || null,
              features: data.features
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean),
              amountCents,
              interval: data.interval,
              includesAi: data.includesAi,
              isActive: data.isActive,
              applyToExisting: data.applyToExisting,
            }))
            const options = { preserveScroll: true, onSuccess: onClose }
            if (plan) form.put(urlFor('admin.subscriptions.plans.update', { id: plan.id }), options)
            else form.post(urlFor('admin.subscriptions.plans.store'), options)
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {plan ? t('payments.admin.edit_plan') : t('payments.admin.new_plan')}
            </DialogTitle>
            <DialogDescription>{t('payments.admin.plans_help')}</DialogDescription>
          </DialogHeader>

          <Field>
            <FieldLabel htmlFor="plan-name">{t('payments.admin.name')}</FieldLabel>
            <Input
              id="plan-name"
              autoFocus
              value={form.data.name}
              placeholder={t('payments.admin.name_placeholder')}
              onChange={(e) => form.setData('name', e.target.value)}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </Field>

          <Field>
            <FieldLabel htmlFor="plan-description">
              {t('payments.admin.plan_description')}
            </FieldLabel>
            <Input
              id="plan-description"
              value={form.data.description}
              placeholder={t('payments.admin.plan_description_placeholder')}
              onChange={(e) => form.setData('description', e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="plan-amount">{t('payments.admin.amount')}</FieldLabel>
              <Input
                id="plan-amount"
                inputMode="decimal"
                value={form.data.amount}
                placeholder="9"
                onChange={(e) => form.setData('amount', e.target.value)}
              />
              {errors.amountCents && (
                <p className="text-sm text-destructive">{errors.amountCents}</p>
              )}
            </Field>
            <Field>
              <FieldLabel>{t('payments.admin.interval')}</FieldLabel>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                {(['month', 'year'] as const).map((interval) => (
                  <button
                    key={interval}
                    type="button"
                    aria-pressed={form.data.interval === interval}
                    onClick={() => form.setData('interval', interval)}
                    className={cn(
                      'rounded-md py-1 text-sm text-muted-foreground',
                      form.data.interval === interval &&
                        'bg-background font-medium text-foreground shadow-xs'
                    )}
                  >
                    {t(`payments.admin.interval_${interval}`)}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="plan-features">{t('payments.admin.features')}</FieldLabel>
            <Textarea
              id="plan-features"
              rows={4}
              value={form.data.features}
              onChange={(e) => form.setData('features', e.target.value)}
            />
            <FieldDescription className="text-xs">
              {t('payments.admin.features_help')}
            </FieldDescription>
          </Field>

          <div className="space-y-3">
            <Field orientation="horizontal">
              <Checkbox
                id="plan-ai"
                checked={form.data.includesAi}
                onCheckedChange={(checked) => form.setData('includesAi', checked === true)}
              />
              <FieldLabel htmlFor="plan-ai" className="font-normal">
                {t('payments.admin.includes_ai_label')}
              </FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                id="plan-active"
                checked={form.data.isActive}
                onCheckedChange={(checked) => form.setData('isActive', checked === true)}
              />
              <FieldLabel htmlFor="plan-active" className="font-normal">
                {t('payments.admin.is_active_label')}
              </FieldLabel>
            </Field>
            {repriced && (
              <Field orientation="horizontal" className="items-start">
                <Checkbox
                  id="plan-apply"
                  checked={form.data.applyToExisting}
                  onCheckedChange={(checked) => form.setData('applyToExisting', checked === true)}
                />
                <div>
                  <FieldLabel htmlFor="plan-apply" className="font-normal">
                    {t('payments.admin.apply_existing')}
                  </FieldLabel>
                  <FieldDescription className="text-xs">
                    {t('payments.admin.apply_existing_help')}
                  </FieldDescription>
                </div>
              </Field>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('payments.admin.cancel')}
            </Button>
            <Button type="submit" disabled={form.processing}>
              {plan ? t('payments.admin.save_plan') : t('payments.admin.create_plan')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl font-semibold tabular-nums">{value}</CardTitle>
        {hint && <CardDescription className="text-xs">{hint}</CardDescription>}
      </CardHeader>
    </Card>
  )
}

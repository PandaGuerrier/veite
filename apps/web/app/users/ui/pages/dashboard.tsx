import { Link } from '@adonisjs/inertia/react'
import { ChevronRight, KeyRound, Settings, Shield, UserPen } from 'lucide-react'
import type React from 'react'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'

import AuthenticatedLayout from '#common/ui/components/authenticated_layout'
import { UserAvatar } from '#common/ui/components/user_avatar'
import useCan from '#common/ui/hooks/use_can'
import { useTranslation } from '#common/ui/hooks/use_translation'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type PageProps = InertiaProps<{
  account: Data.Users.User.Variants['forDashboard']
}>

function QuickLink({
  href,
  icon,
  title,
  description,
}: {
  href: string
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/50"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary [&>svg]:size-5">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="truncate text-sm text-muted-foreground">{description}</p>
      </div>
      <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

export default function DashboardPage({ account }: PageProps) {
  const { t } = useTranslation()
  const can = useCan()

  const firstName = account.fullName?.split(' ')[0]
  const memberSince = new Date(account.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
  })

  return (
    <AuthenticatedLayout breadcrumbs={[{ label: t('users.dashboard.title') }]}>
      <div className="flex flex-col gap-6 pt-8 pb-24">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">
            {firstName
              ? t('users.dashboard.greeting', { name: firstName })
              : t('users.dashboard.greeting_anonymous')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('users.dashboard.description')}</p>
        </header>

        {!account.fullName && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <UserPen className="size-5" />
              </div>
              <div className="flex-1">
                <p className="font-medium">{t('users.dashboard.complete_profile.title')}</p>
                <p className="text-sm text-muted-foreground">
                  {t('users.dashboard.complete_profile.description')}
                </p>
              </div>
              <Button asChild>
                <Link route="settings.index">{t('users.dashboard.complete_profile.action')}</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{t('users.dashboard.account.title')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <UserAvatar user={account} className="size-12 text-base" />
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {account.fullName ?? t('users.dashboard.account.no_name')}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{account.email}</p>
                </div>
              </div>

              <dl className="grid gap-3 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">{t('users.dashboard.account.roles')}</dt>
                  <dd className="flex flex-wrap justify-end gap-1">
                    {account.roles.length > 0 ? (
                      account.roles.map((role) => (
                        <Badge key={role.id} variant="secondary">
                          {role.name}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {t('users.dashboard.account.member_since')}
                  </dt>
                  <dd className="capitalize">{memberSince}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{t('users.dashboard.shortcuts.title')}</CardTitle>
              <CardDescription>{t('users.dashboard.shortcuts.description')}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <QuickLink
                href="/settings"
                icon={<Settings />}
                title={t('users.dashboard.shortcuts.settings.title')}
                description={t('users.dashboard.shortcuts.settings.description')}
              />
              {can.manageUsers && (
                <QuickLink
                  href="/users"
                  icon={<Shield />}
                  title={t('users.dashboard.shortcuts.users.title')}
                  description={t('users.dashboard.shortcuts.users.description')}
                />
              )}
              {can.manageRoles && (
                <QuickLink
                  href="/roles"
                  icon={<KeyRound />}
                  title={t('users.dashboard.shortcuts.roles.title')}
                  description={t('users.dashboard.shortcuts.roles.description')}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthenticatedLayout>
  )
}

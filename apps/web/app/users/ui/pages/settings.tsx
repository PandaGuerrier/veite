import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

import AuthenticatedLayout from '#common/ui/components/authenticated_layout'
import { ProfileForm } from '#users/ui/components/profile_form'
import { SettingsSection } from '#users/ui/components/settings_section'

import { useTranslation } from '#common/ui/hooks/use_translation'

type PageProps = InertiaProps<{
  profile: Data.Users.User.Variants['forProfile']
}>

export default function SettingsPage({ profile }: PageProps) {
  const { t } = useTranslation()

  return (
    <AuthenticatedLayout breadcrumbs={[{ label: t('users.layout.title') }]}>
      <div className="mx-auto w-full max-w-[840px] px-4 pt-8 pb-24 sm:px-6 lg:px-10">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{t('users.layout.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('users.layout.description')}</p>
        </header>

        <SettingsSection
          title={t('users.profile.title')}
          description={t('users.profile.description')}
          last
        >
          <ProfileForm user={profile} />
        </SettingsSection>
      </div>
    </AuthenticatedLayout>
  )
}

import { Link } from '@adonisjs/inertia/react'
import { LinkIcon, LogIn } from 'lucide-react'

import { Button } from '@workspace/ui/components/button'

import { Form } from '#common/ui/components/form'
import { useTranslation } from '#common/ui/hooks/use_translation'

import AuthLayout from '#auth/ui/components/auth_layout'
import { AuthStatus } from '#auth/ui/components/auth_status'

import type { InertiaProps } from '#core/ui/types'

type PageProps = InertiaProps<{ token: string | null; email: string | null; minutes: number }>

export default function MagicLinkPage({ token, email, minutes }: PageProps) {
  const { t } = useTranslation()

  if (!token || !email) {
    return (
      <AuthLayout>
        <AuthStatus
          tone="destructive"
          icon={<LinkIcon />}
          title={t('auth.magic_link.invalid.title')}
          description={t('auth.magic_link.invalid.description', { minutes })}
        >
          <Button className="w-full" asChild>
            <Link route="auth.sign_in.show">{t('auth.magic_link.invalid.back')}</Link>
          </Button>
        </AuthStatus>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <AuthStatus
        icon={<LogIn />}
        title={t('auth.magic_link.confirm.title')}
        description={
          <>
            {t('auth.magic_link.confirm.description')}{' '}
            <span className="font-medium text-foreground">{email}</span>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          <Form route="auth.magic_link.handle" routeParams={{ token }}>
            {({ processing }) => (
              <Button type="submit" className="w-full" disabled={processing} autoFocus>
                {t('auth.magic_link.confirm.submit')}
              </Button>
            )}
          </Form>
          <Button variant="ghost" className="w-full" asChild>
            <Link route="auth.sign_in.show">{t('auth.magic_link.confirm.not_you')}</Link>
          </Button>
        </div>
      </AuthStatus>
    </AuthLayout>
  )
}

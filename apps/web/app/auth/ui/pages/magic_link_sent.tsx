import { Link } from '@adonisjs/inertia/react'
import { MailCheck } from 'lucide-react'

import { Button } from '@workspace/ui/components/button'
import { toast } from '@workspace/ui/hooks/use-toast'

import { Form } from '#common/ui/components/form'
import { useTranslation } from '#common/ui/hooks/use_translation'

import AuthLayout from '#auth/ui/components/auth_layout'
import { AuthStatus } from '#auth/ui/components/auth_status'

import type { InertiaProps } from '#core/ui/types'

type PageProps = InertiaProps<{ email: string; minutes: number }>

export default function MagicLinkSentPage({ email, minutes }: PageProps) {
  const { t } = useTranslation()

  return (
    <AuthLayout>
      <AuthStatus
        icon={<MailCheck />}
        title={t('auth.magic_link.sent.title')}
        description={
          <>
            {t('auth.magic_link.sent.description')}{' '}
            <span className="font-medium text-foreground">{email}</span>
          </>
        }
      >
        <p className="rounded-md border bg-muted/40 p-3 text-center text-sm text-muted-foreground">
          {t('auth.magic_link.sent.hint', { minutes })}
        </p>

        <div className="flex flex-col gap-2">
          <Form
            route="auth.magic_link.send"
            onSuccess={() => toast(t('auth.magic_link.sent.toast'))}
          >
            {({ processing }) => (
              <>
                <input type="hidden" name="email" value={email} />
                <Button type="submit" variant="outline" className="w-full" disabled={processing}>
                  {t('auth.magic_link.sent.resend')}
                </Button>
              </>
            )}
          </Form>
          <Button variant="ghost" className="w-full" asChild>
            <Link route="auth.sign_in.show">{t('auth.magic_link.sent.change_email')}</Link>
          </Button>
        </div>
      </AuthStatus>
    </AuthLayout>
  )
}

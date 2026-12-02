import { useForm } from '@inertiajs/react'
import { Modal } from 'adonis-inertia-modal/react'
import { MailPlus, Send } from 'lucide-react'

import { Button } from '@workspace/ui/components/button'
import { Field, FieldLabel } from '@workspace/ui/components/field'
import { FieldErrorBag } from '@workspace/ui/components/field-error-bag'
import { Input } from '@workspace/ui/components/input'
import { Progress } from '@workspace/ui/components/progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { Textarea } from '@workspace/ui/components/textarea'
import { toast } from '@workspace/ui/hooks/use-toast'
import { cn } from '@workspace/ui/lib/utils'

import { urlFor } from '~/app/client'

import { useTranslation } from '#common/ui/hooks/use_translation'
import { defaultRoleId, roleOptions } from '#users/ui/components/users_types'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type PageProps = InertiaProps<{
  roles: Data.Users.Role[]
}>

export default function InviteUserPage({ roles: roleList }: PageProps) {
  const { t } = useTranslation()
  const roles = roleOptions(roleList)

  const { data, setData, errors, post, progress, processing } = useForm<{
    email: string
    roleId: string
    description: string | null
  }>({
    email: '',
    roleId: defaultRoleId(roleList),
    description: '',
  })

  return (
    <Modal maxWidth="md">
      {({ close }) => (
        <div className="space-y-4">
          <header className="text-left space-y-1">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <MailPlus /> {t('users.invite.title')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('users.invite.description')}</p>
          </header>

          <form
            id="invite-user-form"
            onSubmit={(e) => {
              e.preventDefault()
              post(urlFor('users.invite.handle'), {
                preserveScroll: true,
                onSuccess: () => {
                  close()
                  toast(t('users.invite.toast.title'), { description: data.email })
                },
              })
            }}
            className="space-y-4"
          >
            <Field>
              <FieldLabel htmlFor="email">{t('users.invite.form.email.label')}</FieldLabel>
              <Input
                id="email"
                placeholder={t('users.invite.form.email.placeholder')}
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                className={errors?.email ? 'border-destructive' : ''}
              />
              <FieldErrorBag errors={errors} field="email" />
            </Field>

            <Field>
              <FieldLabel htmlFor="roleId">{t('users.invite.form.role.label')}</FieldLabel>
              <Select value={data.roleId} onValueChange={(value) => setData('roleId', value)}>
                <SelectTrigger className={errors?.roleId ? 'border-destructive' : ''}>
                  <SelectValue placeholder={t('users.invite.form.role.placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {roles.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        <span className="text-sm">{role.label}</span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldErrorBag errors={errors} field="roleId" />
            </Field>

            <Field>
              <FieldLabel htmlFor="description">
                {t('users.invite.form.description.label')}
              </FieldLabel>
              <Textarea
                id="description"
                placeholder={t('users.invite.form.description.placeholder')}
                value={data.description ?? ''}
                onChange={(e) => setData('description', e.target.value)}
                className={cn('resize-none', errors?.description ? 'border-destructive' : '')}
              />
              <FieldErrorBag errors={errors} field="description" />
            </Field>

            {progress && (
              <Progress value={progress.percentage} max={100} className="w-full h-2 rounded mt-2" />
            )}
          </form>

          <footer className="flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              {t('users.invite.actions.cancel')}
            </Button>
            <Button type="submit" form="invite-user-form" disabled={processing}>
              {t('users.invite.actions.submit')} <Send />
            </Button>
          </footer>
        </div>
      )}
    </Modal>
  )
}

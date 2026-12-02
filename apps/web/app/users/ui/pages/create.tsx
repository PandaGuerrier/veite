import { useForm } from '@inertiajs/react'
import { Modal } from 'adonis-inertia-modal/react'

import { Button } from '@workspace/ui/components/button'
import { Progress } from '@workspace/ui/components/progress'
import { toast } from '@workspace/ui/hooks/use-toast'

import { urlFor } from '~/app/client'

import { useTranslation } from '#common/ui/hooks/use_translation'
import UserFormFields, { type UserFormData } from '#users/ui/components/user_form_fields'
import { defaultRoleIds, roleOptions } from '#users/ui/components/users_types'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type PageProps = InertiaProps<{
  roles: Data.Users.Role[]
}>

export default function CreateUserPage({ roles }: PageProps) {
  const { t } = useTranslation()

  const { data, setData, errors, post, progress, processing } = useForm<UserFormData>({
    fullName: '',
    email: '',
    roleIds: defaultRoleIds(roles),
  })

  return (
    <Modal maxWidth="md">
      {({ close }) => (
        <div className="space-y-4">
          <header className="text-left space-y-1">
            <h2 className="text-lg font-semibold">{t('users.action.create.title')}</h2>
            <p className="text-sm text-muted-foreground">{t('users.action.create.description')}</p>
          </header>

          <form
            id="create-user-form"
            onSubmit={(e) => {
              e.preventDefault()
              post(urlFor('users.store'), {
                preserveScroll: true,
                onSuccess: () => {
                  close()
                  toast(t('users.action.toast.title'), {
                    description: data.fullName || data.email,
                  })
                },
              })
            }}
          >
            <UserFormFields
              data={data}
              errors={errors}
              setData={setData}
              roles={roleOptions(roles)}
            />

            {progress && (
              <Progress value={progress.percentage} max={100} className="w-full h-2 rounded mt-4" />
            )}
          </form>

          <footer className="flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              {t('users.action.actions.cancel')}
            </Button>
            <Button type="submit" form="create-user-form" disabled={processing}>
              {t('users.action.actions.add')}
            </Button>
          </footer>
        </div>
      )}
    </Modal>
  )
}

import { Checkbox } from '@workspace/ui/components/checkbox'
import { Field, FieldLabel } from '@workspace/ui/components/field'
import { FieldErrorBag } from '@workspace/ui/components/field-error-bag'
import { Input } from '@workspace/ui/components/input'

import { useTranslation } from '#common/ui/hooks/use_translation'
import { type RoleOption } from '#users/ui/components/users_types'

export type UserFormData = {
  fullName: string
  email: string
  roleIds: string[]
}

interface Props {
  data: UserFormData
  errors: Partial<Record<keyof UserFormData, string>>
  setData: <K extends keyof UserFormData>(key: K, value: UserFormData[K]) => void
  roles: RoleOption[]
}

/** Shared form fields for create and edit modals. */
export default function UserFormFields({ data, errors, setData, roles }: Props) {
  const { t } = useTranslation()

  const toggleRole = (roleId: string, checked: boolean) => {
    setData(
      'roleIds',
      checked ? [...data.roleIds, roleId] : data.roleIds.filter((id) => id !== roleId)
    )
  }

  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel htmlFor="fullName">{t('users.action.form.full_name.label')}</FieldLabel>
        <Input
          id="fullName"
          placeholder={t('users.action.form.full_name.placeholder')}
          value={data.fullName}
          onChange={(e) => setData('fullName', e.target.value)}
          className={errors?.fullName ? 'border-destructive' : ''}
        />
        <FieldErrorBag errors={errors} field="fullName" />
      </Field>

      <Field>
        <FieldLabel htmlFor="email">{t('users.action.form.email.label')}</FieldLabel>
        <Input
          id="email"
          placeholder={t('users.action.form.email.placeholder')}
          value={data.email}
          onChange={(e) => setData('email', e.target.value)}
          className={errors?.email ? 'border-destructive' : ''}
        />
        <FieldErrorBag errors={errors} field="email" />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t('users.action.form.role.label')}</p>
        <div
          className={`rounded-md border p-3 space-y-2 ${errors?.roleIds ? 'border-destructive' : ''}`}
        >
          {roles.map((role) => (
            <Field key={role.value} orientation="horizontal">
              <Checkbox
                id={`role-${role.value}`}
                checked={data.roleIds.includes(role.value)}
                onCheckedChange={(checked) => toggleRole(role.value, checked === true)}
              />
              <FieldLabel htmlFor={`role-${role.value}`} className="font-normal">
                {role.label}
              </FieldLabel>
            </Field>
          ))}
        </div>
        <FieldErrorBag errors={errors} field="roleIds" />
      </div>
    </div>
  )
}

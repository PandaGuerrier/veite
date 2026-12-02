import { Checkbox } from '@workspace/ui/components/checkbox'
import { Field, FieldLabel } from '@workspace/ui/components/field'
import { FieldErrorBag } from '@workspace/ui/components/field-error-bag'
import { Input } from '@workspace/ui/components/input'

import { useTranslation } from '#common/ui/hooks/use_translation'

export type RoleFormData = {
  name: string
  permissions: string[]
  isDefault: boolean
}

interface Props {
  data: RoleFormData
  errors: Partial<Record<string, string>>
  setData: <K extends keyof RoleFormData>(key: K, value: RoleFormData[K]) => void
  permissions: string[]
  lockDefault?: boolean
}

function groupPermissions(permissions: string[]): [string, string[]][] {
  const groups = new Map<string, string[]>()
  for (const permission of permissions) {
    const [group] = permission.split('.')
    groups.set(group, [...(groups.get(group) ?? []), permission])
  }
  return Array.from(groups.entries())
}

/** Shared form fields for role create and edit modals. */
export default function RoleFormFields({ data, errors, setData, permissions, lockDefault }: Props) {
  const { t } = useTranslation()

  const toggle = (permission: string, checked: boolean) => {
    setData(
      'permissions',
      checked ? [...data.permissions, permission] : data.permissions.filter((p) => p !== permission)
    )
  }

  const toggleGroup = (items: string[], checked: boolean) => {
    const rest = data.permissions.filter((p) => !items.includes(p))
    setData('permissions', checked ? [...rest, ...items] : rest)
  }

  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel htmlFor="name">{t('users.roles.form.name.label')}</FieldLabel>
        <Input
          id="name"
          placeholder={t('users.roles.form.name.placeholder')}
          value={data.name}
          onChange={(e) => setData('name', e.target.value)}
          className={errors?.name ? 'border-destructive' : ''}
        />
        <FieldErrorBag errors={errors} field="name" />
      </Field>

      <Field orientation="horizontal">
        <Checkbox
          id="isDefault"
          checked={data.isDefault}
          disabled={lockDefault}
          onCheckedChange={(checked) => setData('isDefault', checked === true)}
        />
        <div className="space-y-0.5">
          <FieldLabel htmlFor="isDefault">{t('users.roles.form.is_default.label')}</FieldLabel>
          <p className="text-xs text-muted-foreground">
            {t('users.roles.form.is_default.description')}
          </p>
        </div>
      </Field>

      <div className="space-y-3">
        <p className="text-sm font-medium">{t('users.roles.form.permissions.label')}</p>
        {groupPermissions(permissions).map(([group, items]) => {
          const selected = items.filter((p) => data.permissions.includes(p)).length
          return (
            <fieldset key={group} className="rounded-md border p-3 space-y-2">
              <legend className="px-1 text-xs font-medium uppercase text-muted-foreground">
                {t(`users.permission_groups.${group}`)}
              </legend>
              <Field orientation="horizontal">
                <Checkbox
                  id={`group-${group}`}
                  checked={
                    selected === items.length ? true : selected > 0 ? 'indeterminate' : false
                  }
                  onCheckedChange={(checked) => toggleGroup(items, checked === true)}
                />
                <FieldLabel htmlFor={`group-${group}`}>
                  {t('users.roles.form.permissions.select_all')}
                </FieldLabel>
              </Field>
              {items.map((permission) => (
                <Field key={permission} orientation="horizontal">
                  <Checkbox
                    id={permission}
                    checked={data.permissions.includes(permission)}
                    onCheckedChange={(checked) => toggle(permission, checked === true)}
                  />
                  <FieldLabel htmlFor={permission} className="font-normal">
                    {t(`users.permissions.${permission}`)}
                  </FieldLabel>
                </Field>
              ))}
            </fieldset>
          )
        })}
        <FieldErrorBag errors={errors} field="permissions" />
      </div>
    </div>
  )
}

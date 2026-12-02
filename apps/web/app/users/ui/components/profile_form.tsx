import { useForm } from '@inertiajs/react'
import React from 'react'

import { useTranslation } from '#common/ui/hooks/use_translation'
import { urlFor } from '~/app/client'

import { Button } from '@workspace/ui/components/button'
import { Field, FieldGroup, FieldLabel, FieldSet } from '@workspace/ui/components/field'
import { FieldErrorBag } from '@workspace/ui/components/field-error-bag'
import { Input } from '@workspace/ui/components/input'
import { toast } from '@workspace/ui/hooks/use-toast'

import type { Data } from '@generated/data'

interface Props {
  user: Data.Users.User.Variants['forProfile']
}

export function ProfileForm({ user }: Props) {
  const { t } = useTranslation()

  const { data, setData, errors, put, processing } = useForm({
    fullName: user.fullName ?? '',
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    put(urlFor('profile.update'), {
      preserveScroll: true,
      onSuccess: () => {
        toast(t('users.action.toast.type_success'), {
          description: t('users.action.toast.settings_updated', {
            setting: t('users.layout.profile'),
          }),
        })
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FieldSet>
        <FieldGroup>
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
            <p id="email">{user.email}</p>
          </Field>

          <Field orientation="responsive">
            <Button type="submit" disabled={processing}>
              {t('users.action.actions.save')}
            </Button>
          </Field>
        </FieldGroup>
      </FieldSet>
    </form>
  )
}

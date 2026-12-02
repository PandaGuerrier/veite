import { useForm } from '@inertiajs/react'
import { AlertTriangleIcon } from 'lucide-react'

import { toast } from '@workspace/ui/hooks/use-toast'

import { ConfirmDialog } from '#common/ui/components/confirm_dialog'
import { useTranslation } from '#common/ui/hooks/use_translation'
import { urlFor } from '~/app/client'

import type { Data } from '@generated/data'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  role: Data.Users.Role.Variants['forList']
}

export function RolesDeleteDialog({ open, onOpenChange, role }: Props) {
  const { delete: destroy, processing } = useForm()
  const { t } = useTranslation()

  const handleDelete = () => {
    destroy(urlFor('roles.destroy', { id: role.id }), {
      preserveScroll: true,
      onSuccess: () => {
        onOpenChange(false)
        toast(t('users.roles.toast.deleted'), { description: role.name })
      },
    })
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      handleConfirm={handleDelete}
      disabled={processing}
      isLoading={processing}
      title={
        <span className="text-destructive flex items-center gap-2">
          <AlertTriangleIcon className="mr-1 inline-block stroke-destructive" size={18} />
          <span>{t('users.roles.delete.title')}</span>
        </span>
      }
      desc={t('users.roles.delete.description', { name: role.name, count: role.usersCount })}
      confirmText={t('users.delete.confirm_button')}
      destructive
    />
  )
}

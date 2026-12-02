import { useForm } from '@inertiajs/react'
import { AlertTriangleIcon } from 'lucide-react'

import { toast } from '@workspace/ui/hooks/use-toast'

import { ConfirmDialog } from '#common/ui/components/confirm_dialog'
import { urlFor } from '~/app/client'

import type { Data } from '@generated/data'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  provider: Data.Ai.AiProvider.Variants['forList']
}

export function AiProvidersDeleteDialog({ open, onOpenChange, provider }: Props) {
  const { delete: destroy, processing } = useForm()

  const handleDelete = () => {
    destroy(urlFor('ai_providers.destroy', { id: provider.id }), {
      preserveScroll: true,
      onSuccess: () => {
        onOpenChange(false)
        toast('Provider supprimé', { description: provider.name })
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
          <span>Supprimer le provider</span>
        </span>
      }
      desc={`Supprimer « ${provider.name} » et sa clé API ?`}
      confirmText="Supprimer"
      destructive
    />
  )
}

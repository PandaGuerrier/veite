import { useState } from 'react'
import { router } from '@inertiajs/react'
import { AlertTriangle, EditIcon, Eraser, Plus, TrashIcon, Zap } from 'lucide-react'
import { ModalLink } from 'adonis-inertia-modal/react'

import { Badge } from '@workspace/ui/components/badge'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { toast } from '@workspace/ui/hooks/use-toast'

import { urlFor } from '~/app/client'

import AdminLayout from '#common/ui/components/admin_layout'
import Heading from '#common/ui/components/heading'
import { Main } from '#common/ui/components/main'

import { AiConfigTransfer } from '#ai/ui/components/ai_config_transfer'
import { AiProvidersDeleteDialog } from '#ai/ui/components/ai_providers_delete_dialog'
import { AI_DRIVER_LABELS, AI_REASONING_EFFORT_LABELS } from '#ai/ui/components/ai_provider_labels'
import { AiProviderTestChat } from '#ai/ui/components/ai_provider_test_chat'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type AiProvider = Data.Ai.AiProvider.Variants['forList']

type PageProps = InertiaProps<{
  providers: AiProvider[]
  canTransferConfig: boolean
}>

export default function ListAiProvidersPage({
  providers,
  canTransferConfig,
}: PageProps) {
  const [deleting, setDeleting] = useState<AiProvider | null>(null)

  const activate = (provider: AiProvider) => {
    router.post(
      urlFor('ai_providers.activate', { id: provider.id }),
      {},
      {
        preserveScroll: true,
        onSuccess: () => toast('Provider réactivé', { description: provider.name }),
      }
    )
  }

  const resetErrors = (provider: AiProvider) => {
    router.delete(urlFor('ai_providers.errors.destroy', { id: provider.id }), {
      preserveScroll: true,
      onSuccess: () => toast('Erreurs effacées', { description: provider.name }),
    })
  }

  return (
    <AdminLayout breadcrumbs={[{ label: 'Providers IA' }]}>
      <Main>
        <Heading
          title="Providers IA"
          description="Les requêtes sont réparties entre toutes les clés. Chaque clé utilise le modèle le moins cher qu'elle peut."
        >
          <div className="flex flex-wrap gap-2">
            {canTransferConfig && (
              <AiConfigTransfer
                currentProviders={providers.length}
              />
            )}
            <ModalLink
              href={urlFor('ai_providers.create')}
              className={buttonVariants({ size: 'sm' })}
            >
              <span>Ajouter des clés</span>
              <Plus size={18} />
            </ModalLink>
          </div>
        </Heading>

        {canTransferConfig && (
          <p className="flex items-center gap-2 rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
            <AlertTriangle size={16} className="shrink-0" />
            L'export contient toutes les clés API en clair : ne le partagez pas
            et supprimez-le après usage. Réservé aux admins.
          </p>
        )}

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead className="hidden md:table-cell">Modèle</TableHead>
                <TableHead className="hidden md:table-cell">Clé API</TableHead>
                <TableHead className="w-[160px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {providers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Aucun provider. Ajoutez-en un pour activer les fonctionnalités IA.
                  </TableCell>
                </TableRow>
              )}
              {providers.map((provider) => (
                <TableRow key={provider.id}>
                  <TableCell className="font-medium">
                    <span className="flex flex-wrap items-center gap-2">
                      {provider.name}
                      {provider.exhausted && <Badge variant="destructive">Épuisé</Badge>}
                      {provider.errorCount > 0 && (
                        <Badge variant="outline" className="border-destructive text-destructive">
                          {provider.errorCount} erreur{provider.errorCount > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </span>
                    {provider.lastError && (
                      <p
                        className="mt-1 max-w-xl font-mono text-xs font-normal break-words whitespace-normal text-destructive"
                        title={provider.lastErrorAt ?? undefined}
                      >
                        {provider.lastErrorAt &&
                          `${new Date(provider.lastErrorAt).toLocaleString('fr-FR')} — `}
                        {provider.lastError}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>{AI_DRIVER_LABELS[provider.driver] ?? provider.driver}</TableCell>
                  <TableCell className="hidden md:table-cell font-mono text-xs">
                    {provider.model}
                    {provider.apiEndpoint && (
                      <span className="block text-muted-foreground">{provider.apiEndpoint}</span>
                    )}
                    {provider.reasoningEffort && (
                      <span className="block text-muted-foreground">
                        Réflexion : {AI_REASONING_EFFORT_LABELS[provider.reasoningEffort]}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell font-mono text-xs text-muted-foreground">
                    {provider.maskedApiKey}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {provider.errorCount > 0 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Effacer les erreurs"
                          title="Effacer les erreurs"
                          onClick={() => resetErrors(provider)}
                        >
                          <Eraser size={16} />
                        </Button>
                      )}
                      {provider.exhausted && (
                        <Button variant="outline" size="sm" onClick={() => activate(provider)}>
                          <Zap size={14} />
                          <span>Réactiver</span>
                        </Button>
                      )}
                      <ModalLink
                        href={urlFor('ai_providers.edit', { id: provider.id })}
                        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                        aria-label="Modifier"
                      >
                        <EditIcon size={16} />
                      </ModalLink>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        aria-label="Supprimer"
                        onClick={() => setDeleting(provider)}
                      >
                        <TrashIcon size={16} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <AiProviderTestChat providers={providers} />


        {deleting && (
          <AiProvidersDeleteDialog
            open={deleting !== null}
            onOpenChange={(open) => !open && setDeleting(null)}
            provider={deleting}
          />
        )}
      </Main>
    </AdminLayout>
  )
}

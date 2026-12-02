import { useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { AlertTriangleIcon, Download, Upload } from 'lucide-react'

import { Button, buttonVariants } from '@workspace/ui/components/button'
import { toast } from '@workspace/ui/hooks/use-toast'

import { ConfirmDialog } from '#common/ui/components/confirm_dialog'
import { urlFor } from '~/app/client'

interface ImportedConfig {
  version: number
  exportedAt?: string
  providers: { name: string; driver: string; model: string; apiKey: string }[]
}

/** Light check for the preview: the server validates every field again. */
function parseConfig(text: string): ImportedConfig | string {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return "Ce fichier n'est pas du JSON valide."
  }
  const config = json as Partial<ImportedConfig> | null
  if (!config || typeof config !== 'object' || config.version !== 1) {
    return "Ce fichier n'est pas un export de config IA (version 1)."
  }
  if (!Array.isArray(config.providers)) {
    return 'Il manque la liste des providers.'
  }
  return config as ImportedConfig
}

const masked = (apiKey: unknown) => (typeof apiKey === 'string' ? `••••${apiKey.slice(-4)}` : '?')

interface Props {
  currentProviders: number
}

export function AiConfigTransfer({ currentProviders }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ file: string; config: ImportedConfig } | null>(null)
  const [processing, setProcessing] = useState(false)

  const pick = async (file: File | undefined) => {
    if (!file) return
    const config = parseConfig(await file.text())
    if (typeof config === 'string') {
      toast('Import impossible', { description: config })
      return
    }
    setPending({ file: file.name, config })
  }

  const confirm = () => {
    if (!pending) return
    router.post(urlFor('ai_providers.import'), pending.config as never, {
      preserveScroll: true,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onSuccess: () => {
        setPending(null)
        toast('Config IA importée', { description: pending.file })
      },
      onError: (errors) => {
        toast('Import refusé', {
          description: Object.entries(errors)
            .slice(0, 3)
            .map(([field, message]) => `${field} : ${message}`)
            .join(' · '),
        })
      },
    })
  }

  return (
    <>
      <a
        href={urlFor('ai_providers.export')}
        download
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
        title="Le fichier contient toutes les clés API en clair"
      >
        <span>Exporter</span>
        <Download size={18} />
      </a>
      <Button
        variant="outline"
        size="sm"
        onClick={() => input.current?.click()}
        title="Remplace toute la config IA par celle d'un fichier exporté"
      >
        <span>Importer</span>
        <Upload size={18} />
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      {pending && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setPending(null)}
          handleConfirm={confirm}
          isLoading={processing}
          title={
            <span className="text-destructive flex items-center gap-2">
              <AlertTriangleIcon className="mr-1 inline-block stroke-destructive" size={18} />
              <span>Remplacer la config IA</span>
            </span>
          }
          desc={
            <div className="space-y-3 text-sm">
              <p>
                « {pending.file} »
                {pending.config.exportedAt &&
                  `, exporté le ${new Date(pending.config.exportedAt).toLocaleString('fr-FR')}`}
                . Les {currentProviders} provider(s) actuels seront{' '}
                <strong>supprimés</strong> et remplacés par :
              </p>
              <div className="max-h-60 overflow-y-auto rounded-md border p-2 font-mono text-xs">
                <p className="mb-1 font-sans font-medium text-foreground">
                  {pending.config.providers.length} provider(s)
                </p>
                {pending.config.providers.map((provider, index) => (
                  <p key={`p${index}`}>
                    {provider.name} · {provider.driver} · {provider.model} ·{' '}
                    {masked(provider.apiKey)}
                  </p>
                ))}
              </div>
            </div>
          }
          cancelBtnText="Annuler"
          confirmText="Tout remplacer"
          destructive
        />
      )}
    </>
  )
}

import { useForm } from '@inertiajs/react'
import { Modal } from 'adonis-inertia-modal/react'

import { Button } from '@workspace/ui/components/button'
import { toast } from '@workspace/ui/hooks/use-toast'

import { urlFor } from '~/app/client'

import AiProviderFormFields, {
  type AiProviderFormData,
} from '#ai/ui/components/ai_provider_form_fields'

import type { InertiaProps } from '#core/ui/types'

type PageProps = InertiaProps<{
  drivers: string[]
}>

export default function CreateAiProviderPage({ drivers }: PageProps) {
  const { data, setData, errors, post, processing } = useForm<AiProviderFormData>({
    driver: drivers[0] ?? '',
    apiKey: '',
    apiKeys: '',
    apiEndpoint: '',
  })

  return (
    <Modal maxWidth="lg">
      {({ close }) => (
        <div className="space-y-4">
          <header className="text-left space-y-1">
            <h2 className="text-lg font-semibold">Ajouter des clés API</h2>
            <p className="text-sm text-muted-foreground">
              Collez une ou plusieurs clés d'une même API : chacune devient un provider. Les clés
              sont chiffrées en base.
            </p>
          </header>

          <form
            id="create-ai-provider-form"
            onSubmit={(e) => {
              e.preventDefault()
              post(urlFor('ai_providers.store'), {
                preserveScroll: true,
                onSuccess: () => {
                  close()
                  toast('Clés ajoutées')
                },
              })
            }}
          >
            <AiProviderFormFields data={data} errors={errors} setData={setData} drivers={drivers} />
          </form>

          <footer className="flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              Annuler
            </Button>
            <Button type="submit" form="create-ai-provider-form" disabled={processing}>
              Ajouter
            </Button>
          </footer>
        </div>
      )}
    </Modal>
  )
}

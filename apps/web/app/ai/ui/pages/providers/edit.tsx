import { useForm } from '@inertiajs/react'
import { Modal } from 'adonis-inertia-modal/react'

import { Button } from '@workspace/ui/components/button'
import { toast } from '@workspace/ui/hooks/use-toast'

import { urlFor } from '~/app/client'

import AiProviderFormFields, {
  type AiProviderFormData,
} from '#ai/ui/components/ai_provider_form_fields'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type PageProps = InertiaProps<{
  provider: Data.Ai.AiProvider.Variants['forEdit']
  drivers: string[]
}>

export default function EditAiProviderPage({ provider, drivers }: PageProps) {
  const { data, setData, errors, put, processing } = useForm<AiProviderFormData>({
    driver: provider.driver,
    apiKey: '',
    apiKeys: '',
    apiEndpoint: provider.apiEndpoint ?? '',
  })

  return (
    <Modal maxWidth="lg">
      {({ close }) => (
        <div className="space-y-4">
          <header className="text-left space-y-1">
            <h2 className="text-lg font-semibold">Modifier le provider IA</h2>
            <p className="text-sm text-muted-foreground">
              Laissez la clé API vide pour conserver celle enregistrée. Le modèle est choisi à
              nouveau à l'enregistrement.
            </p>
          </header>

          <form
            id="edit-ai-provider-form"
            onSubmit={(e) => {
              e.preventDefault()
              put(urlFor('ai_providers.update', { id: provider.id }), {
                preserveScroll: true,
                onSuccess: () => {
                  close()
                  toast('Provider enregistré', { description: provider.name })
                },
              })
            }}
          >
            <AiProviderFormFields
              data={data}
              errors={errors}
              setData={setData}
              drivers={drivers}
              maskedApiKey={provider.maskedApiKey}
            />
          </form>

          <footer className="flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              Annuler
            </Button>
            <Button type="submit" form="edit-ai-provider-form" disabled={processing}>
              Enregistrer
            </Button>
          </footer>
        </div>
      )}
    </Modal>
  )
}

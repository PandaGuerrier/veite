import { useForm } from '@inertiajs/react'
import { useState } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@workspace/ui/components/alert'
import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { Field, FieldGroup, FieldLabel, FieldSet } from '@workspace/ui/components/field'
import { FieldErrorBag } from '@workspace/ui/components/field-error-bag'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'

import AdminLayout from '#common/ui/components/admin_layout'
import { ConfirmDialog } from '#common/ui/components/confirm_dialog'
import Heading from '#common/ui/components/heading'
import { Main } from '#common/ui/components/main'
import { urlFor } from '~/app/client'

import type { InertiaProps } from '#core/ui/types'

type PageProps = InertiaProps<{
  reach: { ios: number; android: number }
  storeUrls: { ios: string | null; android: string | null }
  minVersion: string | null
}>

export default function PushAnnouncementsPage({ reach, storeUrls, minVersion }: PageProps) {
  const [confirming, setConfirming] = useState(false)
  const { data, setData, errors, post, processing } = useForm({
    title: 'Nouvelle version de Moviess 🚀',
    body: 'Mets à jour l’app pour profiter des nouveautés. Touche ici pour l’installer.',
  })
  const devices = reach.ios + reach.android
  const missingStores = (['ios', 'android'] as const).filter(
    (platform) => reach[platform] > 0 && !storeUrls[platform]
  )

  function send() {
    post(urlFor('push_announcements.store'), {
      preserveScroll: true,
      onFinish: () => setConfirming(false),
    })
  }

  return (
    <AdminLayout breadcrumbs={[{ label: 'Annonces push' }]}>
      <Main>
        <Heading
          title="Annoncer une nouvelle version"
          description="Une notification sur chaque appareil inscrit. La toucher ouvre la fiche de l’app sur son store."
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardHeader>
              <CardTitle>Message</CardTitle>
              <CardDescription>
                Court : l’écran de verrouillage coupe au-delà de deux lignes.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  setConfirming(true)
                }}
              >
                <FieldSet>
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="title">Titre</FieldLabel>
                      <Input
                        id="title"
                        value={data.title}
                        maxLength={80}
                        onChange={(event) => setData('title', event.target.value)}
                      />
                      <FieldErrorBag errors={errors} field="title" />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="body">Texte</FieldLabel>
                      <Textarea
                        id="body"
                        rows={3}
                        value={data.body}
                        maxLength={180}
                        onChange={(event) => setData('body', event.target.value)}
                      />
                      <FieldErrorBag errors={errors} field="body" />
                    </Field>
                    <Field orientation="responsive">
                      <Button type="submit" disabled={processing || devices === 0}>
                        Envoyer à {devices} appareil{devices > 1 ? 's' : ''}
                      </Button>
                    </Field>
                  </FieldGroup>
                </FieldSet>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Destinataires</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  iOS : <strong>{reach.ios}</strong> appareil{reach.ios > 1 ? 's' : ''}
                </p>
                <p>
                  Android : <strong>{reach.android}</strong> appareil{reach.android > 1 ? 's' : ''}
                </p>
                <p className="text-muted-foreground">
                  Version minimale exigée : {minVersion ?? 'aucune'}
                </p>
              </CardContent>
            </Card>

            {missingStores.length > 0 && (
              <Alert variant="destructive">
                <AlertTitle>Lien du store manquant</AlertTitle>
                <AlertDescription>
                  {missingStores
                    .map((p) => (p === 'ios' ? 'APP_STORE_URL_IOS' : 'APP_STORE_URL_ANDROID'))
                    .join(', ')}{' '}
                  n’est pas configuré : sur ces appareils, la notification ouvrira l’app au lieu du
                  store.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>

        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title="Envoyer à tout le monde ?"
          desc={`${devices} appareil${devices > 1 ? 's' : ''} recevront « ${data.title} ». Une notification envoyée ne se retire pas.`}
          cancelBtnText="Annuler"
          confirmText="Envoyer"
          isLoading={processing}
          handleConfirm={send}
        />
      </Main>
    </AdminLayout>
  )
}

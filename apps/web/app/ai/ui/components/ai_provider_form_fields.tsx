import { Field, FieldLabel } from '@workspace/ui/components/field'
import { FieldErrorBag } from '@workspace/ui/components/field-error-bag'
import { Input } from '@workspace/ui/components/input'
import { PasswordInput } from '@workspace/ui/components/password-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'

import { Textarea } from '@workspace/ui/components/textarea'

import {
  AI_DRIVER_ENDPOINT_PLACEHOLDERS,
  AI_DRIVER_LABELS,
} from '#ai/ui/components/ai_provider_labels'

export type AiProviderFormData = {
  driver: string
  /** Edit: one key, empty keeps the stored one. */
  apiKey: string
  /** Create: one key per line. */
  apiKeys: string
  /** Empty = the driver's official API. */
  apiEndpoint: string
}

interface Props {
  data: AiProviderFormData
  errors: Partial<Record<string, string>>
  setData: <K extends keyof AiProviderFormData>(key: K, value: AiProviderFormData[K]) => void
  drivers: string[]
  /** Set on edit: the key stays unchanged when the field is left empty. */
  maskedApiKey?: string
}

/** Shared form fields for AI provider create and edit modals. */
export default function AiProviderFormFields({
  data,
  errors,
  setData,
  drivers,
  maskedApiKey,
}: Props) {
  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel htmlFor="driver">Provider</FieldLabel>
        <Select value={data.driver} onValueChange={(value) => setData('driver', value)}>
          <SelectTrigger id="driver" className="w-full">
            <SelectValue placeholder="Choisir un provider" />
          </SelectTrigger>
          <SelectContent>
            {drivers.map((driver) => (
              <SelectItem key={driver} value={driver}>
                {AI_DRIVER_LABELS[driver] ?? driver}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldErrorBag errors={errors} field="driver" />
      </Field>

      <Field>
        <FieldLabel htmlFor="apiEndpoint">API endpoint</FieldLabel>
        <Input
          id="apiEndpoint"
          type="url"
          placeholder={AI_DRIVER_ENDPOINT_PLACEHOLDERS[data.driver] ?? ''}
          value={data.apiEndpoint}
          onChange={(e) => setData('apiEndpoint', e.target.value)}
          className={errors?.apiEndpoint ? 'border-destructive' : ''}
        />
        <FieldErrorBag errors={errors} field="apiEndpoint" />
      </Field>

      {maskedApiKey ? (
        <Field>
          <FieldLabel htmlFor="apiKey">Clé API</FieldLabel>
          <PasswordInput
            id="apiKey"
            autoComplete="off"
            placeholder={`${maskedApiKey} — laisser vide pour la conserver`}
            value={data.apiKey}
            onChange={(e) => setData('apiKey', e.target.value)}
            className={errors?.apiKey ? 'border-destructive' : ''}
          />
          <FieldErrorBag errors={errors} field="apiKey" />
        </Field>
      ) : (
        <Field>
          <FieldLabel htmlFor="apiKeys">Clés API</FieldLabel>
          <Textarea
            id="apiKeys"
            autoComplete="off"
            spellCheck={false}
            rows={6}
            placeholder="Une clé par ligne"
            value={data.apiKeys}
            onChange={(e) => setData('apiKeys', e.target.value)}
            className={`font-mono text-xs ${errors?.apiKeys ? 'border-destructive' : ''}`}
          />
          <FieldErrorBag errors={errors} field="apiKeys" />
        </Field>
      )}

      <p className="text-xs text-muted-foreground">
        Le modèle le moins cher que la clé peut utiliser est choisi automatiquement, et les requêtes
        sont réparties entre toutes les clés.
      </p>
    </div>
  )
}

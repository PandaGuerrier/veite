import { usePage } from '@inertiajs/react'
import { Eraser, SendHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { cn } from '@workspace/ui/lib/utils'

import { urlFor } from '~/app/client'

import { SmoothText } from '#common/ui/components/smooth_text'
import { postStreamedText } from '#common/ui/utils/post_streamed_text'

import type { Data } from '@generated/data'

type AiProvider = Data.Ai.AiProvider.Variants['forList']

interface Message {
  from: 'user' | 'assistant' | 'error'
  text: string
}

/** Small chat to try a provider straight from the admin, without activating it. */
export function AiProviderTestChat({ providers }: { providers: AiProvider[] }) {
  const { csrf, user } = usePage().props
  const [providerId, setProviderId] = useState(() => providers[0]?.id ?? '')
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [thinking, setThinking] = useState(false)
  /** The answer while it is being written. */
  const [writing, setWriting] = useState<string | null>(null)
  /** Index of the answer that types itself out: streamed bubble and final message share it. */
  const [typing, setTyping] = useState<number | null>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, thinking, writing])

  if (providers.length === 0) return null

  async function send(event: React.FormEvent) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || thinking || !providerId) return

    const history = messages
      .filter((m): m is Message & { from: 'user' | 'assistant' } => m.from !== 'error')
      .slice(-20)
    setDraft('')
    setMessages((current) => [...current, { from: 'user', text: message }])
    setThinking(true)
    setTyping(messages.length + 1)
    try {
      const reply = await postStreamedText(
        urlFor('ai_providers.test_messages.store', { id: providerId }),
        { message, history },
        csrf,
        user?.id,
        setWriting
      )
      setMessages((current) => [...current, { from: 'assistant', text: reply }])
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error)
      setMessages((current) => [...current, { from: 'error', text }])
    } finally {
      setThinking(false)
      setWriting(null)
    }
  }

  return (
    <section className="mt-8 rounded-md border">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div>
          <h2 className="font-semibold">Tester un provider</h2>
          <p className="text-sm text-muted-foreground">
            Les messages partent directement au provider choisi, sans basculer sur un autre.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={providerId}
            onValueChange={(id) => {
              setProviderId(id)
              setMessages([])
            }}
          >
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Choisir un provider" />
            </SelectTrigger>
            <SelectContent>
              {providers.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>
                  {provider.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Effacer la conversation"
            title="Effacer la conversation"
            disabled={messages.length === 0 || thinking}
            onClick={() => setMessages([])}
          >
            <Eraser size={16} />
          </Button>
        </div>
      </header>

      <div className="flex h-80 flex-col gap-3 overflow-y-auto p-4 text-sm">
        {messages.length === 0 && !thinking && (
          <p className="m-auto text-muted-foreground">Envoie un message pour tester l'IA.</p>
        )}
        {(writing === null
          ? messages
          : [...messages, { from: 'assistant' as const, text: writing }]
        ).map((message, index) => (
          <div
            key={index}
            className={cn(
              'max-w-[80%] rounded-2xl px-3.5 py-2 whitespace-pre-wrap break-words',
              message.from === 'user' && 'self-end bg-primary text-primary-foreground',
              message.from === 'assistant' && 'self-start bg-muted',
              message.from === 'error' &&
                'self-start border border-destructive font-mono text-xs text-destructive'
            )}
          >
            {index === typing ? <SmoothText text={message.text} /> : message.text}
          </div>
        ))}
        {thinking && writing === null && (
          <div className="self-start text-muted-foreground">L'IA réfléchit…</div>
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="flex gap-2 border-t p-4">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Écris un message…"
          maxLength={2000}
          aria-label="Message"
        />
        <Button type="submit" disabled={!draft.trim() || thinking} aria-label="Envoyer">
          <SendHorizontal size={16} />
        </Button>
      </form>
    </section>
  )
}

import { getTransmit } from '#common/ui/hooks/get_transmit'

let nextStream = 0

/**
 * POSTs to a route that answers `{ text }` (an AI answer). With `onText`, the text is
 * also shown while it is written: the server broadcasts it on the signed-in user's
 * Transmit channel tagged with this request's `streamId`, so only this caller gets it.
 * `onText` receives the whole text so far; the promise resolves with the final one.
 */
export async function postStreamedText(
  url: string,
  body: object,
  csrf: string,
  userId: string | undefined,
  onText?: (text: string) => void
): Promise<string> {
  // crypto.randomUUID only exists on HTTPS/localhost.
  const streamId = `${Date.now().toString(36)}-${nextStream++}-${Math.random().toString(36).slice(2)}`
  const streaming = Boolean(onText && userId)

  let stop = async () => {}
  if (streaming) {
    // The server only reaches subscriptions already open when the answer starts.
    const transmit = await getTransmit()
    const subscription = transmit.subscription(`users/${userId}/streams`)
    subscription.onMessage<{ streamId: string; text: string }>((event) => {
      if (event.streamId === streamId) onText!(event.text)
    })
    await subscription.create().catch(() => {})
    stop = () => subscription.delete().catch(() => {})
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrf,
      },
      body: JSON.stringify(streaming ? { ...body, streamId } : body),
    })
    const payload = (await response.json().catch(() => ({}))) as { text?: string; error?: string }
    if (!response.ok || payload.text === undefined) {
      throw new Error(payload.error ?? `HTTP ${response.status}`)
    }
    return payload.text
  } finally {
    void stop()
  }
}

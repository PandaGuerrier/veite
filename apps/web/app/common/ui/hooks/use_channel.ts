import { useEffect, useRef } from 'react'

import { getTransmit } from '#common/ui/hooks/get_transmit'

/**
 * Subscribes to a Transmit channel for the lifetime of the component. The
 * latest `onMessage` is always called, so callers don't need to memoize it.
 */
export function useChannel<T>(channel: string | null, onMessage: (payload: T) => void) {
  const handler = useRef(onMessage)
  handler.current = onMessage

  useEffect(() => {
    if (!channel) return

    let cancelled = false
    let unsubscribe: (() => Promise<void>) | null = null

    void getTransmit().then(async (transmit) => {
      if (cancelled) return
      const subscription = transmit.subscription(channel)
      subscription.onMessage<T>((payload) => handler.current(payload))
      await subscription.create()
      // Unmounted while the subscription request was in flight.
      if (cancelled) return subscription.delete()
      unsubscribe = () => subscription.delete()
    })

    return () => {
      cancelled = true
      void unsubscribe?.()
    }
  }, [channel])
}

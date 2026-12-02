import type { Transmit } from '@adonisjs/transmit-client'

let transmitPromise: Promise<Transmit> | null = null

/**
 * One Transmit (SSE) client per tab, lazily loaded in its own chunk: every
 * channel subscription shares the same EventSource.
 */
export function getTransmit(): Promise<Transmit> {
  transmitPromise ??= import('@adonisjs/transmit-client').then(
    ({ Transmit }) => new Transmit({ baseUrl: window.location.origin })
  )
  return transmitPromise
}

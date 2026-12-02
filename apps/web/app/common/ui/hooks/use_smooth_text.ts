import { useEffect, useRef, useState } from 'react'

/** Steady reading pace, in characters per second. */
const BASE_SPEED = 40
/** Share of the not-yet-shown text revealed per second: a big chunk arriving is caught up fast. */
const CATCH_UP = 5

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Reveals `text` character by character at a smooth pace instead of in the chunks the
 * network delivers. When `text` grows (a streamed answer), the reveal carries on;
 * when it is replaced by something else, it starts over.
 *
 * Returns how many characters (code points, so emojis never split) are shown.
 */
export function useSmoothText(text: string): { chars: string[]; shown: number } {
  const chars = Array.from(text)
  const position = useRef(0)
  const previous = useRef<string[]>([])
  const [shown, setShown] = useState(0)

  // A text that doesn't continue what is on screen (a new line, a failover) restarts.
  const on = previous.current.slice(0, Math.floor(position.current))
  if (on.some((char, index) => chars[index] !== char)) position.current = 0
  previous.current = chars

  useEffect(() => {
    if (prefersReducedMotion()) {
      position.current = chars.length
      setShown(chars.length)
      return
    }

    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      const backlog = chars.length - position.current
      if (backlog <= 0) {
        setShown(chars.length)
        return
      }
      position.current = Math.min(
        chars.length,
        position.current + Math.max(BASE_SPEED, backlog * CATCH_UP) * seconds
      )
      setShown(Math.floor(position.current))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text])

  return { chars, shown: Math.min(shown, chars.length) }
}

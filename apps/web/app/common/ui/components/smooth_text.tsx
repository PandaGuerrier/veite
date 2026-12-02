import { useSmoothText } from '#common/ui/hooks/use_smooth_text'

/** The last characters fade in, like ink settling, while the text is being revealed. */
const FADING_TAIL = 8

/**
 * Text that types itself out smoothly — for AI answers streamed in chunks. Keep the
 * same element mounted while the text grows (same `key`), or the reveal restarts.
 */
export function SmoothText({ text }: { text: string }) {
  const { chars, shown } = useSmoothText(text)
  const revealing = shown < chars.length
  const tailStart = revealing ? Math.max(0, shown - FADING_TAIL) : shown

  return (
    <>
      {chars.slice(0, tailStart).join('')}
      {chars.slice(tailStart, shown).map((char, index) => (
        <span
          key={tailStart + index}
          style={{ opacity: (shown - tailStart - index) / (shown - tailStart + 1) }}
        >
          {char}
        </span>
      ))}
    </>
  )
}

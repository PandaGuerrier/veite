import { useEffect, useState } from 'react'

const ROWS = 9

interface Headline {
  title: string
  source: string
}

/**
 * The app's welcome backdrop on the web: tilted rows of today's headlines drifting sideways,
 * alternately left and right. Each row is drawn twice so the CSS loop has no visible seam.
 */
export default function HeadlineWall() {
  const [headlines, setHeadlines] = useState<Headline[]>([])

  useEffect(() => {
    fetch('/api/v1/showcase', { headers: { accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((body: { data: Headline[] }) => setHeadlines(body.data))
      .catch(() => {})
  }, [])

  const rows =
    headlines.length === 0
      ? []
      : Array.from({ length: ROWS }, (_, row) => {
          const offset = (row * 5) % headlines.length
          return [...headlines.slice(offset), ...headlines.slice(0, offset)].slice(0, 8)
        })

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes headline-drift { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @media (prefers-reduced-motion: reduce) { .headline-row { animation: none !important } }
      `}</style>
      <div className="absolute -top-24 -right-40 -left-40 flex -rotate-[8deg] flex-col gap-3 sm:gap-4">
        {rows.map((row, index) => (
          <div
            key={index}
            className="headline-row flex w-max gap-3 sm:gap-4"
            style={{
              animation: `headline-drift ${90 + index * 9}s linear infinite`,
              animationDirection: index % 2 === 1 ? 'reverse' : 'normal',
            }}
          >
            {[...row, ...row].map((headline, i) => (
              <div
                key={`${headline.title}-${i}`}
                className="flex h-[96px] w-[260px] shrink-0 flex-col justify-between rounded-xl border border-white/10 bg-white/[0.06] p-3 sm:h-[112px] sm:w-[320px] sm:p-4"
              >
                <span className="text-[10px] font-extrabold tracking-[0.14em] text-orange-400 uppercase">
                  {headline.source}
                </span>
                <span className="line-clamp-2 text-sm leading-snug font-semibold text-white/85 sm:text-base">
                  {headline.title}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

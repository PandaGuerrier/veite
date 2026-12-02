import { useEffect, useState } from 'react'

const ROWS = 6

/**
 * The app's welcome backdrop on the web: tilted rows of trending posters drifting sideways,
 * alternately left and right. Each row is drawn twice so the CSS loop has no visible seam.
 */
export default function PosterWall() {
  const [posters, setPosters] = useState<string[]>([])

  useEffect(() => {
    fetch('/api/v1/showcase', { headers: { accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((body: { data: string[] }) => setPosters(body.data))
      .catch(() => {})
  }, [])

  const rows =
    posters.length === 0
      ? []
      : Array.from({ length: ROWS }, (_, row) => {
          const offset = (row * 7) % posters.length
          return [...posters.slice(offset), ...posters.slice(0, offset)].slice(0, 14)
        })

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes poster-drift { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @media (prefers-reduced-motion: reduce) { .poster-row { animation: none !important } }
      `}</style>
      <div className="absolute -top-24 -right-40 -left-40 flex -rotate-[8deg] flex-col gap-3 sm:gap-4">
        {rows.map((row, index) => (
          <div
            key={index}
            className="poster-row flex w-max gap-3 sm:gap-4"
            style={{
              animation: `poster-drift ${70 + index * 9}s linear infinite`,
              animationDirection: index % 2 === 1 ? 'reverse' : 'normal',
            }}
          >
            {[...row, ...row].map((path, i) => (
              <img
                key={`${path}-${i}`}
                src={`https://image.tmdb.org/t/p/w342${path}`}
                alt=""
                loading="lazy"
                className="h-[180px] w-[120px] shrink-0 rounded-xl object-cover sm:h-[240px] sm:w-[160px]"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

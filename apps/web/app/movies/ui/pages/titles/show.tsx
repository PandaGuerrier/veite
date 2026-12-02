import { Head, usePage } from '@inertiajs/react'
import { cn } from '@workspace/ui/lib/utils'
import { Clapperboard, Play, Star } from 'lucide-react'

import { AppleLogo, appStoreId, GLASS } from '#common/ui/components/app_store_button'
import Seo from '#common/ui/components/seo'
import LegalNotice from '#marketing/ui/components/legal_notice'
import type { TitleDetails } from '#movies/types/catalog_service'

const IMAGE = 'https://image.tmdb.org/t/p'

interface PageProps {
  title: TitleDetails
}

/**
 * The page a link shared from the app lands on: the title's card, lit by a violet glow from the
 * top, under a slim sticky bar to open or get the app.
 */
export default function TitlePage({ title }: PageProps) {
  const { url, props } = usePage<{ appUrl: string; appStoreUrl: string | null }>()
  const storeId = appStoreId(props.appStoreUrl)
  const appLink = `moviess://title/${title.mediaType}/${title.tmdbId}`

  const facts = [
    title.releaseYear,
    title.runtime ? `${title.runtime} min` : null,
    title.seasons ? `${title.seasons} saison${title.seasons > 1 ? 's' : ''}` : null,
  ].filter(Boolean)
  const kind = title.mediaType === 'tv' ? 'Série' : 'Film'

  return (
    <div className="dark relative min-h-svh bg-black text-white">
      <Seo
        title={title.releaseYear ? `${title.title} (${title.releaseYear})` : title.title}
        description={title.overview || `${kind} à découvrir sur Moviess.`}
        image={title.posterPath ? `${IMAGE}/w780${title.posterPath}` : null}
      />
      {storeId && (
        // Safari's own "Open / Get" banner: it opens the app on this title when installed.
        <Head>
          <meta
            head-key="apple-itunes-app"
            name="apple-itunes-app"
            content={`app-id=${storeId}, app-argument=${new URL(url, props.appUrl).toString()}`}
          />
        </Head>
      )}

      {title.backdropPath && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[70svh]">
          <img
            src={`${IMAGE}/w1280${title.backdropPath}`}
            alt=""
            className="size-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-linear-to-b from-black/40 via-black/70 to-black" />
        </div>
      )}

      {/* A violet light from the top of the window, like the app's VioletGlow. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[45svh]"
        style={{
          background:
            'radial-gradient(ellipse 70% 100% at 50% 0%, rgba(124, 58, 237, 0.45), rgba(124, 58, 237, 0.12) 45%, transparent 75%)',
        }}
      />

      {/* The install call: one slim glass bar that stays at the top, present without pushing. */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-black/40 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2.5 sm:px-8">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
            <Clapperboard className="size-4" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="text-sm font-bold">Moviess</span>
            <span className="text-xs text-white/60">
              On t'a partagé ce {title.mediaType === 'tv' ? 'titre' : 'film'}
            </span>
          </div>
          <a
            href={appLink}
            className={cn('shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold', GLASS)}
          >
            Ouvrir
          </a>
          {props.appStoreUrl ? (
            <a
              href={props.appStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-black transition hover:bg-white/90"
            >
              <AppleLogo className="size-3.5" /> Obtenir
            </a>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/60">
              <AppleLogo className="size-3.5" /> Bientôt
            </span>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-4xl flex-col gap-8 px-4 py-10 sm:px-8">
        <div className="flex flex-col gap-6 sm:flex-row">
          {title.posterPath && (
            <img
              src={`${IMAGE}/w500${title.posterPath}`}
              alt={title.title}
              className="w-40 shrink-0 self-center rounded-2xl shadow-2xl sm:w-56 sm:self-start"
            />
          )}
          <div className="flex flex-col gap-3">
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{title.title}</h1>
            <p className="flex flex-wrap items-center gap-x-2 text-white/70">
              {facts.join(' · ')}
              {title.voteAverage > 0 && (
                <span className="inline-flex items-center gap-1">
                  {facts.length > 0 && '· '}
                  <Star className="size-4 fill-current" /> {title.voteAverage.toFixed(1)}
                </span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-white/20 px-3 py-1 text-sm font-semibold">
                {kind}
              </span>
              {title.genres.map((genre) => (
                <span
                  key={genre.id}
                  className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold"
                >
                  {genre.name}
                </span>
              ))}
            </div>
            {title.tagline && <p className="text-white/60 italic">{title.tagline}</p>}
          </div>
        </div>

        {title.overview && <p className="text-lg leading-relaxed text-white/90">{title.overview}</p>}

        {title.directors.length > 0 && (
          <p>
            <span className="text-white/60">Réalisation : </span>
            {title.directors.join(', ')}
          </p>
        )}

        {title.cast.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="font-bold">Casting</h2>
            <ul className="flex flex-col gap-1">
              {title.cast.slice(0, 6).map((member) => (
                <li key={`${member.name}-${member.character}`}>
                  {member.name}
                  {member.character && (
                    <span className="text-white/60">{'  '}{member.character}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {title.trailer && (
          <a
            href={`https://www.youtube.com/watch?v=${title.trailer.key}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'inline-flex items-center gap-2 self-start rounded-full px-5 py-3 font-semibold transition',
              GLASS
            )}
          >
            <Play className="size-4 fill-current" /> Voir la bande-annonce
          </a>
        )}

        <p className="text-sm text-white/50">
          Moviess ne diffuse aucun film : retrouve-le chez ton service ou au cinéma. Données
          fournies par TMDB.
        </p>
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-4 py-6 text-xs text-white/60">
        <a
          href="/"
          className="rounded-full border border-white/20 px-3 py-1.5 font-extrabold tracking-[0.12em] uppercase transition-colors hover:border-white hover:text-white"
        >
          Moviess
        </a>
        <a
          href="/privacy"
          className="rounded-full border border-white/20 px-3 py-1.5 font-extrabold tracking-[0.12em] uppercase transition-colors hover:border-white hover:text-white"
        >
          Confidentialité
        </a>
        <LegalNotice />
      </footer>
    </div>
  )
}

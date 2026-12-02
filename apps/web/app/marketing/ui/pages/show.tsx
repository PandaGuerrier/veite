import { Link } from '@adonisjs/inertia/react'
import { Clapperboard } from 'lucide-react'

import AppStoreButton from '#common/ui/components/app_store_button'
import Seo from '#common/ui/components/seo'
import LegalNotice from '#marketing/ui/components/legal_notice'
import PosterWall from '#common/ui/components/poster_wall'

export default function Page() {
  return (
    <div className="dark relative flex min-h-svh flex-col overflow-hidden bg-black text-white">
      <Seo
        title="Moviess"
        description="Trouve le film ou la série de ce soir selon ton humeur, en un swipe."
      />
      <PosterWall />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.85)_55%,#000_100%)]" />

      <header className="relative z-10 flex items-center justify-end px-4 py-4 sm:px-8">
        <Link
          route="auth.sign_in.show"
          className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase backdrop-blur transition-colors hover:bg-white/15"
        >
          Backoffice
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-white text-black shadow-2xl">
          <Clapperboard className="size-8" />
        </div>
        <h1 className="text-5xl font-black tracking-tight sm:text-7xl">Moviess</h1>
        <p className="max-w-md text-lg text-white/80 sm:text-xl">
          Ton prochain film, en un swipe.
          <br />
          Choisis ton humeur, swipe, et regarde avec tes amis.
        </p>
        <AppStoreButton className="mt-2" />
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-4 py-6 text-xs text-white/60">
        <a
          href="/privacy"
          className="rounded-full border border-white/20 px-3 py-1.5 font-extrabold tracking-[0.12em] uppercase transition-colors hover:border-white hover:text-white"
        >
          Confidentialité
        </a>
        <LegalNotice />
        <span className="ml-2">© {new Date().getFullYear()} Moviess · Données films : TMDB</span>
      </footer>
    </div>
  )
}

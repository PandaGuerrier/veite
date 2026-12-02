import { usePage } from '@inertiajs/react'
import { cn } from '@workspace/ui/lib/utils'

/** The Apple logo, as on Apple's own "Download on the App Store" badge. */
export function AppleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 384 512" aria-hidden className={className} fill="currentColor">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  )
}

/** A frosted glass surface for a link over a dark page, lighter on hover. */
export const GLASS =
  'border border-white/20 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-md hover:border-white/30 hover:bg-white/15'

/** The App Store id (`id123456789` in the store URL), for Safari's Smart App Banner. */
export function appStoreId(url: string | null) {
  return url?.match(/id(\d+)/)?.[1] ?? null
}

/**
 * The App Store download button, iOS only (no Android version planned). Until the app is
 * published (no APP_STORE_URL_IOS), it reads "Bientôt sur l'App Store" and links nowhere.
 */
export default function AppStoreButton({
  className,
  variant = 'solid',
}: {
  className?: string
  /** `glass`: translucent over a dark, lit background (shared title page). */
  variant?: 'solid' | 'glass'
}) {
  const { appStoreUrl } = usePage<{ appStoreUrl: string | null }>().props
  const classes = cn(
    'inline-flex items-center gap-3 rounded-2xl px-5 py-3 text-left shadow-xl transition',
    variant === 'solid' ? 'bg-white text-black' : GLASS,
    appStoreUrl && 'hover:scale-[1.03] active:scale-[0.98]',
    className
  )
  const content = (
    <>
      <AppleLogo className="size-7 shrink-0" />
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] font-medium">
          {appStoreUrl ? 'Télécharger dans' : 'Bientôt sur'}
        </span>
        <span className="text-xl font-semibold tracking-tight">l'App Store</span>
      </span>
    </>
  )

  return appStoreUrl ? (
    <a href={appStoreUrl} target="_blank" rel="noopener noreferrer" className={classes}>
      {content}
    </a>
  ) : (
    <span className={classes}>{content}</span>
  )
}

import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'

import { Button } from '@workspace/ui/components/button'

interface AutoRedirectButtonProps {
  href: string
  label: string
  delayMs: number
}

// A link that follows itself once its fill reaches the end; clicking goes there right away.
export function AutoRedirectButton({ href, label, delayMs }: AutoRedirectButtonProps) {
  const [filling, setFilling] = useState(false)

  useEffect(() => {
    // Next frame, so the fill transitions from 0 instead of starting full.
    const frame = requestAnimationFrame(() => setFilling(true))
    const redirect = setTimeout(() => router.visit(href), delayMs)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(redirect)
    }
  }, [href, delayMs])

  return (
    <Button size="lg" className="relative w-full overflow-hidden" asChild>
      <Link href={href}>
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-background/15 ease-linear motion-reduce:hidden"
          style={{
            width: filling ? '100%' : '0%',
            transitionProperty: 'width',
            transitionDuration: `${delayMs}ms`,
          }}
        />
        <span className="relative">{label}</span>
      </Link>
    </Button>
  )
}

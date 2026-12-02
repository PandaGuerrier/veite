import React from 'react'

import { cn } from '@workspace/ui/lib/utils'

interface Props extends React.PropsWithChildren {
  icon: React.ReactNode
  title: string
  description: React.ReactNode
  tone?: 'default' | 'destructive'
}

/** Centered icon + heading block shared by the magic-link status screens. */
export function AuthStatus({ icon, title, description, tone = 'default', children }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className={cn(
            'flex size-12 items-center justify-center rounded-full [&>svg]:size-6',
            tone === 'destructive'
              ? 'bg-destructive/10 text-destructive'
              : 'bg-primary/10 text-primary'
          )}
        >
          {icon}
        </div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-balance text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}

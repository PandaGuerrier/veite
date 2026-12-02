import React from 'react'

import { Toaster } from '@workspace/ui/components/sonner'

import HeadlineWall from '#common/ui/components/headline_wall'

export interface AuthLayoutProps extends React.PropsWithChildren {}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <>
      <Toaster />

      <div className="dark relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-black px-4 py-10 text-foreground">
        <HeadlineWall />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.85)_55%,#000_100%)]" />

        <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">

          <div className="w-full rounded-3xl border border-white/10 bg-black/60 p-8 shadow-2xl backdrop-blur-xl [&_[data-slot=button]]:rounded-full [&_[data-slot=input]]:rounded-full">
            {children}
          </div>
        </div>
      </div>
    </>
  )
}

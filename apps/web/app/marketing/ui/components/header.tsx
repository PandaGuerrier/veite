import { useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { ArrowRight, ArrowRightSquare, ChevronDownIcon, MenuIcon, XIcon } from 'lucide-react'
import { Button } from '@workspace/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu'
import { cn } from '@workspace/ui/lib/utils'

import Container from '#marketing/ui/components/container'
import { AppLogo } from '#common/ui/components/app_logo'

interface NavLink {
  title: string
  href: string
  description?: string
  special?: boolean
}

interface NavGroup {
  title: string
  children: NavLink[]
}

type NavItem = NavLink | NavGroup

const LINKS: NavItem[] = []

export default function HeaderSection() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-6 md:h-[76px]">
        <AppLogo />

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((item) =>
            'children' in item ? (
              <DropdownMenu key={item.title}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="group">
                    {item.title}
                    <ChevronDownIcon className="transition-transform group-data-[state=open]:rotate-180" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  sideOffset={12}
                  className="w-auto min-w-80 bg-background rounded-2xl border border-border p-2 shadow-[6px_6px_0_var(--pink)] ring-0 duration-300 ease-in-out data-[side=bottom]:slide-in-from-top-4 data-open:zoom-in-90 z-40"
                >
                  {item.children.map((child) => (
                    <DropdownMenuItem
                      key={child.href}
                      className="group/item cursor-pointer items-center justify-between gap-6 rounded-xl px-4 py-3.5 transition-colors duration-200 ease-in-out focus:bg-blue"
                      asChild
                    >
                      <Link href={child.href}>
                        <span className="flex flex-col gap-1">
                          <span className="text-base font-black tracking-[0.04em] uppercase">
                            {child.title}
                          </span>
                          {child.description && (
                            <span className="text-sm text-muted-foreground">
                              {child.description}
                            </span>
                          )}
                        </span>
                        <ArrowRight className="size-5 -translate-x-1 text-primary opacity-0 transition-all duration-200 ease-in-out group-focus/item:translate-x-0 group-focus/item:opacity-100" />
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                key={item.href}
                variant="ghost"
                className={cn(item.special && 'text-primary')}
                asChild
              >
                <Link href={item.href}>{item.title}</Link>
              </Button>
            )
          )}

          <Button className="ml-3" asChild>
            <Link route="auth.sign_in.show">
              <ArrowRightSquare /> Se connecter
            </Link>
          </Button>
        </nav>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden"
        >
          {menuOpen ? <XIcon /> : <MenuIcon />}
        </Button>
      </Container>

      {menuOpen && (
        <div className="border-t border-border md:hidden">
          <Container className="flex flex-col gap-1 py-6">
            {LINKS.map((item) =>
              'children' in item ? (
                <div key={item.title} className="flex flex-col gap-1 pb-2">
                  <span className="px-2.5 py-2 text-xs font-extrabold tracking-[0.14em] text-primary uppercase">
                    {item.title}
                  </span>
                  {item.children.map((child) => (
                    <Button
                      key={child.href}
                      variant="ghost"
                      size="lg"
                      className="justify-start"
                      asChild
                    >
                      <Link href={child.href} onClick={() => setMenuOpen(false)}>
                        {child.title}
                      </Link>
                    </Button>
                  ))}
                </div>
              ) : (
                <Button
                  key={item.href}
                  variant="ghost"
                  size="lg"
                  className={cn('justify-start', item.special && 'text-primary')}
                  asChild
                >
                  <Link href={item.href} onClick={() => setMenuOpen(false)}>
                    {item.title}
                  </Link>
                </Button>
              )
            )}

            <Button size="lg" className="mt-4 w-full" asChild>
              <Link route="auth.sign_in.show">
                <ArrowRightSquare /> Se connecter
              </Link>
            </Button>
          </Container>
        </div>
      )}
    </header>
  )
}

import { Link } from '@adonisjs/inertia/react'
import { Clapperboard } from 'lucide-react'

import { Title } from '@workspace/ui/components/title'

export function AppLogo() {
  return (
    <Link route="marketing.show" prefetch className="flex items-center space-x-2">
      <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Clapperboard className="size-4" />
      </div>
      <div className="ml-1 grid flex-1 text-left leading-tight text-sm">
        <Title variant={'primary'} size={'xs'}>
          Moviess
        </Title>
        <span className={'font-bold'}>Quoi regarder ce soir ?</span>
      </div>
    </Link>
  )
}

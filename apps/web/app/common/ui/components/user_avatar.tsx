import { cn } from '@workspace/ui/lib/utils'

import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar'

export interface NavUserProps {
  user: {
    fullName: string | null | undefined
    email: string
  }
  className?: string
  shape?: 'circle' | 'square'
}

function generateFallbackText(user: { fullName?: string | null; email: string }): string {
  if (user.fullName) {
    const initials = user.fullName
      .split(' ')
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
    return initials
  }
  return user.email.slice(0, 2).toUpperCase()
}

export function UserAvatar({ user, className, shape = 'circle' }: NavUserProps) {
  const fallbackText = generateFallbackText(user)

  return (
    <Avatar className={cn('h-8 w-8', className)} shape={shape}>
      <AvatarFallback>{fallbackText}</AvatarFallback>
    </Avatar>
  )
}

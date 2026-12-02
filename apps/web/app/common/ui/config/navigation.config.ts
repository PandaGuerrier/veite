import type { SimpleTFunction } from '#common/ui/hooks/use_translation'

import {
  BarChart3,
  Bot,
  Home,
  KeyRound,
  LogOut,
  Megaphone,
  Settings,
  Shield,
  Users,
} from 'lucide-react'

import type { NavMainItem, NavUserOptionsGroup } from '#common/ui/types/navigation'

export function getNavUser(t: SimpleTFunction): NavUserOptionsGroup[] {
  return [
    [
      {
        title: t('common.layout.navUser.settings'),
        url: '/settings',
        icon: Settings,
      },
      {
        title: t('common.layout.navUser.adminPanel'),
        url: '/users',
        icon: Shield,
        can: 'manageUsers',
      },
    ],
    [
      {
        title: t('common.layout.navUser.logout'),
        url: '/logout',
        icon: LogOut,
        method: 'post',
      },
    ],
  ]
}

// Billing stays out of the menus until payments are switched on: the pages exist at /billing.
export function getMainNav(t: SimpleTFunction): NavMainItem[] {
  return [{ title: t('common.layout.navMain.dashboard'), url: '/dashboard' }]
}

export function getAdminNav(t: SimpleTFunction): NavMainItem[] {
  return [
    { title: t('common.layout.navMain.dashboard'), url: '/dashboard', icon: Home },
    {
      title: t('common.layout.navMain.administration'),
      items: [
        {
          title: t('common.layout.navMain.users'),
          url: '/users',
          icon: Users,
          can: 'manageUsers',
        },
        {
          title: t('common.layout.navMain.roles'),
          url: '/roles',
          icon: KeyRound,
          can: 'manageRoles',
        },
        {
          title: t('common.layout.navMain.aiProviders'),
          url: '/ai-providers',
          icon: Bot,
          can: 'manageAiProviders',
        },
        {
          title: t('common.layout.navMain.aiStats'),
          url: '/ai-stats',
          icon: BarChart3,
          can: 'manageAiProviders',
        },
        {
          title: t('common.layout.navMain.pushAnnouncements'),
          url: '/push-announcements',
          icon: Megaphone,
          can: 'sendPushes',
        },
      ],
    },
  ]
}

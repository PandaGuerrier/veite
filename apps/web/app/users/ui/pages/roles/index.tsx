import { useState } from 'react'
import { Link } from '@inertiajs/react'
import { EditIcon, Plus, TrashIcon } from 'lucide-react'
import { ModalLink } from 'adonis-inertia-modal/react'

import { Badge } from '@workspace/ui/components/badge'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'

import { urlFor } from '~/app/client'

import AdminLayout from '#common/ui/components/admin_layout'
import Heading from '#common/ui/components/heading'
import { Main } from '#common/ui/components/main'
import { useTranslation } from '#common/ui/hooks/use_translation'

import { RolesDeleteDialog } from '#users/ui/components/roles_delete_dialog'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type Role = Data.Users.Role.Variants['forList']

type PageProps = InertiaProps<{
  roles: Role[]
}>

export default function ListRolesPage({ roles }: PageProps) {
  const { t } = useTranslation()
  const [deleting, setDeleting] = useState<Role | null>(null)

  return (
    <AdminLayout breadcrumbs={[{ label: t('users.roles.index.title') }]}>
      <Main>
        <Heading
          title={t('users.roles.index.title')}
          description={t('users.roles.index.description')}
        >
          <ModalLink href={urlFor('roles.create')} className={buttonVariants({ size: 'sm' })}>
            <span>{t('users.roles.index.add')}</span>
            <Plus size={18} />
          </ModalLink>
        </Heading>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('users.roles.index.columns.name')}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t('users.roles.index.columns.permissions')}
                </TableHead>
                <TableHead>{t('users.roles.index.columns.users')}</TableHead>
                <TableHead className="w-[96px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      {role.name}
                      {role.isDefault && (
                        <Badge variant="outline">{t('users.roles.index.default')}</Badge>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {t('users.roles.index.permissions_count', { count: role.permissions.length })}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`${urlFor('users.index')}?roles[]=${role.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {role.usersCount}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <ModalLink
                        href={urlFor('roles.edit', { id: role.id })}
                        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                        aria-label={t('users.index.table.row_actions.edit')}
                      >
                        <EditIcon size={16} />
                      </ModalLink>
                      {!role.isDefault && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          aria-label={t('users.index.table.row_actions.delete')}
                          onClick={() => setDeleting(role)}
                        >
                          <TrashIcon size={16} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {deleting && (
          <RolesDeleteDialog
            open={deleting !== null}
            onOpenChange={(open) => !open && setDeleting(null)}
            role={deleting}
          />
        )}
      </Main>
    </AdminLayout>
  )
}

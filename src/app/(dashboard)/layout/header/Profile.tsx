'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Icon } from '@iconify/react'
import * as profileData from './data'
import SimpleBar from 'simplebar-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useRouter } from 'next/navigation'

const Profile = () => {
  const router = useRouter()

  const handleLogout = () => {
    // Aquí se podría limpiar el estado local o las cookies si fuera necesario
    router.push('/auth/login')
  }

  return (
    <div className='relative group/menu ps-15 shrink-0'>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <div className='w-9 h-9 bg-primary/10 rounded-full flex items-center justify-center cursor-pointer text-primary hover:bg-primary/20 transition-colors'>
            <Icon icon="solar:user-bold" className="text-xl" />
          </div>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align='end'
          className='w-screen sm:w-[200px] pb-4 pt-2 rounded-sm'>
          <SimpleBar>
            <DropdownMenuItem asChild>
              <Link
                href='/settings'
                className='px-4 py-2 flex justify-between items-center group/link w-full hover:bg-lightprimary hover:text-primary'>
                <div className='flex items-center gap-3 w-full'>
                  <Icon
                    icon="solar:settings-linear"
                    className='text-lg text-muted-foreground group-hover/link:text-primary'
                  />
                  <h5 className='mb-0 text-sm text-muted-foreground group-hover/link:text-primary'>
                    Configuración
                  </h5>
                </div>
              </Link>
            </DropdownMenuItem>
          </SimpleBar>

          <DropdownMenuSeparator className='my-2' />

          <div className='px-4'>
            <Button
              variant='outline'
              className='w-full rounded-md border-error text-error hover:bg-error/5 transition-all'
              onClick={handleLogout}
            >
              Cerrar Sesión
            </Button>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export default Profile

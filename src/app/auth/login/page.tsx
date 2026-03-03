'use client'

import React, { useState } from 'react'
import { Icon } from '@iconify/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        // Simular login
        setTimeout(() => {
            setLoading(false)
            router.push('/overview')
        }, 1500)
    }

    return (
        <div className='space-y-6'>
            <div className='text-center'>
                <h1 className='text-2xl font-bold tracking-tight text-foreground'>Bienvenido de nuevo</h1>
                <p className='text-sm text-muted-foreground mt-2'>Introduce tus credenciales para acceder</p>
            </div>

            <form onSubmit={handleSubmit} className='space-y-4'>
                <div className='space-y-2'>
                    <Label htmlFor='email'>Correo Electrónico</Label>
                    <div className='relative'>
                        <Icon icon='solar:user-linear' className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' width={18} />
                        <Input
                            id='email'
                            type='email'
                            placeholder='tu@ejemplo.com'
                            className='pl-10 h-11 bg-background/50 border-muted-foreground/20 focus:border-primary transition-all'
                            required
                        />
                    </div>
                </div>

                <div className='space-y-2'>
                    <div className='flex items-center justify-between'>
                        <Label htmlFor='password'>Contraseña</Label>
                        <Link href='/auth/forgot-password' className='text-xs text-primary hover:underline'>¿Olvidaste tu contraseña?</Link>
                    </div>
                    <div className='relative'>
                        <Icon icon='solar:lock-password-linear' className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' width={18} />
                        <Input
                            id='password'
                            type='password'
                            placeholder='••••••••'
                            className='pl-10 h-11 bg-background/50 border-muted-foreground/20 focus:border-primary transition-all'
                            required
                        />
                    </div>
                </div>

                <div className='flex items-center space-x-2'>
                    <Checkbox id='remember' />
                    <Label htmlFor='remember' className='text-sm font-normal text-muted-foreground cursor-pointer'>Recordarme por 30 días</Label>
                </div>

                <Button type='submit' className='w-full h-11 font-semibold text-white shadow-lg shadow-primary/25' disabled={loading}>
                    {loading ? (
                        <Icon icon='line-md:loading-twotone-loop' width={20} className='mr-2' />
                    ) : null}
                    Iniciar Sesión
                </Button>
            </form>

            <div className='relative'>
                <div className='absolute inset-0 flex items-center'>
                    <span className='w-full border-t border-border' />
                </div>
                <div className='relative flex justify-center text-xs uppercase'>
                    <span className='bg-background px-2 text-muted-foreground backdrop-blur-none'>O continúa con</span>
                </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
                <Button variant='outline' className='h-11 border-border/50 hover:bg-muted/50 transition-all'>
                    <Icon icon='logos:google-icon' width={18} className='mr-2' />
                    Google
                </Button>
                <Button variant='outline' className='h-11 border-border/50 hover:bg-muted/50 transition-all'>
                    <Icon icon='logos:github-icon' width={18} className='mr-2' />
                    GitHub
                </Button>
            </div>

            <p className='text-center text-sm text-muted-foreground mt-6'>
                ¿No tienes cuenta?{' '}
                <Link href='/auth/register' className='text-primary font-bold hover:underline'>Regístrate aquí</Link>
            </p>
        </div>
    )
}

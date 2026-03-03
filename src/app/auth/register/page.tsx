'use client'

import React, { useState } from 'react'
import { Icon } from '@iconify/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { useRouter } from 'next/navigation'

export default function RegisterPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        // Simular registro
        setTimeout(() => {
            setLoading(false)
            router.push('/overview')
        }, 1500)
    }

    return (
        <div className='space-y-6'>
            <div className='text-center'>
                <h1 className='text-2xl font-bold tracking-tight text-foreground'>Crea tu cuenta</h1>
                <p className='text-sm text-muted-foreground mt-2'>Comienza a gestionar tus finanzas hoy mismo</p>
            </div>

            <form onSubmit={handleSubmit} className='space-y-4'>
                <div className='space-y-2'>
                    <Label htmlFor='name'>Nombre Completo</Label>
                    <div className='relative'>
                        <Icon icon='solar:user-speak-linear' className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' width={18} />
                        <Input
                            id='name'
                            type='text'
                            placeholder='Victor Robles'
                            className='pl-10 h-11 bg-background/50 border-muted-foreground/20 focus:border-primary transition-all'
                            required
                        />
                    </div>
                </div>

                <div className='space-y-2'>
                    <Label htmlFor='email'>Correo Electrónico</Label>
                    <div className='relative'>
                        <Icon icon='solar:letter-linear' className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' width={18} />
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
                    <Label htmlFor='password'>Contraseña</Label>
                    <div className='relative'>
                        <Icon icon='solar:lock-keyhole-linear' className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' width={18} />
                        <Input
                            id='password'
                            type='password'
                            placeholder='••••••••'
                            className='pl-10 h-11 bg-background/50 border-muted-foreground/20 focus:border-primary transition-all'
                            required
                        />
                    </div>
                </div>

                <div className='flex items-start space-x-2 mt-2'>
                    <Checkbox id='terms' required />
                    <Label htmlFor='terms' className='text-xs font-normal text-muted-foreground leading-tight cursor-pointer'>
                        Al registrarte, aceptas nuestros <Link href='#' className='text-primary hover:underline'>Términos de Servicio</Link> y <Link href='#' className='text-primary hover:underline'>Política de Privacidad</Link>.
                    </Label>
                </div>

                <Button type='submit' className='w-full h-11 font-semibold text-white shadow-lg shadow-primary/25' disabled={loading}>
                    {loading ? (
                        <Icon icon='line-md:loading-twotone-loop' width={20} className='mr-2' />
                    ) : null}
                    Crear Cuenta
                </Button>
            </form>

            <p className='text-center text-sm text-muted-foreground mt-6'>
                ¿Ya tienes una cuenta?{' '}
                <Link href='/auth/login' className='text-primary font-bold hover:underline'>Inicia sesión</Link>
            </p>
        </div>
    )
}

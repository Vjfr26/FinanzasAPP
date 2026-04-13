'use client'

import React, { useState } from 'react'
import { Icon } from '@iconify/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ForgotPasswordPage() {
    const [loading, setLoading] = useState(false)
    const [isSent, setIsSent] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        // Simular envío de correo
        setTimeout(() => {
            setLoading(false)
            setIsSent(true)
        }, 1500)
    }

    return (
        <div className='space-y-6'>
            <div className='text-center'>
                <h1 className='text-2xl font-bold tracking-tight text-foreground'>Recuperar Contraseña</h1>
                <p className='text-sm text-muted-foreground mt-2'>
                    {isSent
                        ? 'Hemos enviado instrucciones a tu correo electrónico'
                        : 'Introduce tu email y te enviaremos instrucciones para restablecerla'}
                </p>
            </div>

            {!isSent ? (
                <form onSubmit={handleSubmit} className='space-y-4'>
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

                    <Button type='submit' className='w-full h-11 font-semibold text-white shadow-lg shadow-primary/25' disabled={loading}>
                        {loading ? (
                            <Icon icon='line-md:loading-twotone-loop' width={20} className='mr-2' />
                        ) : null}
                        Enviar Instrucciones
                    </Button>
                </form>
            ) : (
                <div className='bg-primary/5 border border-primary/10 rounded-2xl p-6 text-center animate-in fade-in zoom-in duration-300'>
                    <div className='w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center text-primary mx-auto mb-4'>
                        <Icon icon="solar:check-read-linear" className="text-2xl" />
                    </div>
                    <p className='text-sm font-medium'>¡Correo enviado!</p>
                    <p className='text-xs text-muted-foreground mt-1'>Revisa tu bandeja de entrada y sigue los pasos indicados.</p>
                </div>
            )}

            <p className='text-center text-sm text-muted-foreground mt-6'>
                ¿Recordaste tu contraseña?{' '}
                <Link href='/auth/login' className='text-primary font-bold hover:underline font-dm-sans'>Inicia sesión</Link>
            </p>
        </div>
    )
}

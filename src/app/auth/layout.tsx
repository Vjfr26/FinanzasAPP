'use client'

import React from 'react'
import { Icon } from '@iconify/react'
import Link from 'next/link'

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className='min-h-screen w-full flex items-center justify-center bg-background relative overflow-hidden'>
            {/* Decorative Blobs */}
            <div className='absolute -top-24 -left-24 w-96 h-96 bg-primary/20 rounded-full blur-3xl' />
            <div className='absolute -bottom-24 -right-24 w-96 h-96 bg-secondary/20 rounded-full blur-3xl' />

            <div className='z-10 w-full max-w-[450px] p-4'>
                <div className='flex justify-center mb-8'>
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                            <Icon icon="solar:chart-2-bold" className="text-2xl" />
                        </div>
                        <span className="text-2xl font-bold tracking-tight text-foreground">FinanzasAPP</span>
                    </Link>
                </div>

                <div className='bg-card/40 backdrop-blur-xl border border-border/50 rounded-3xl p-8 shadow-2xl relative overflow-hidden'>
                    {/* Subtle internal gradient */}
                    <div className='absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-none -z-1' />
                    {children}
                </div>

                <p className='text-center mt-8 text-sm text-muted-foreground'>
                    © {new Date().getFullYear()} Victecnology lda. Todos los derechos reservados.
                </p>
            </div>
        </div>
    )
}

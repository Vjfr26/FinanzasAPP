"use client";

import React from "react";
import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

const ProfileWelcome = () => {
    return (
        <CardBox className="bg-primary/5 border-none shadow-none py-6 overflow-hidden relative">
            <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <Icon icon="solar:user-bold-duotone" className="text-3xl" />
                </div>
                <div>
                    <h2 className="text-2xl font-black tracking-tight mb-1">¡Hola de nuevo, Victor!</h2>
                    <p className="text-sm text-muted-foreground font-medium">Aquí tienes el resumen de tu salud financiera de hoy.</p>
                </div>
            </div>
            <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
                <Icon icon="solar:chart-2-bold" className="text-[140px]" />
            </div>
        </CardBox>
    );
};

export default ProfileWelcome;
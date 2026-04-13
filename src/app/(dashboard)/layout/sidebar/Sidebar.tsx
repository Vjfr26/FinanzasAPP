"use client";

import React from "react";
import SidebarContent from "./sidebaritems";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Icon } from "@iconify/react";
import SimpleBar from "simplebar-react";
import "simplebar-react/dist/simplebar.min.css";

const SidebarItem = ({ item, currentPath, onClose }: any) => {
  const active = currentPath === item.url;

  if (item.heading) {
    return <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase mt-8 mb-3 px-4 tracking-wider">{item.heading}</p>;
  }

  return (
    <Link
      href={item.url}
      onClick={onClose}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors mb-1 ${active
        ? "bg-primary text-white shadow-md shadow-primary/20"
        : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
        }`}
    >
      <Icon icon={item.icon} className="text-2xl" />
      <span className="font-semibold text-base">{item.name}</span>
    </Link>
  );
};

const Sidebar = ({ onClose }: { onClose?: () => void }) => {
  const pathname = usePathname();

  return (
    <aside className="bg-background border-r border-border h-screen w-64 flex flex-col sticky top-0">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
            <Icon icon="solar:chart-2-bold" className="text-2xl" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-white">FinanzasPro</span>
        </Link>
      </div>

      <SimpleBar className="flex-1 overflow-x-hidden">
        <div className="px-3">
          {SidebarContent.map((section, idx) => (
            <div key={idx} className="mb-4">
              {section.heading && (
                <p className="text-xs font-bold text-slate-400 uppercase mb-3 px-3 tracking-widest">
                  {section.heading}
                </p>
              )}
              {section.children?.map((item: any) => (
                <SidebarItem key={item.id} item={item} currentPath={pathname} onClose={onClose} />
              ))}
            </div>
          ))}
        </div>
      </SimpleBar>

      <div className="p-4 mt-auto">
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 rounded-xl p-5 border border-indigo-100 dark:border-indigo-900 shadow-sm flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 shadow-sm">
            <Icon icon="solar:gem-bold-duotone" className="text-3xl text-indigo-600" />
          </div>
          <p className="text-base font-bold text-slate-800 dark:text-slate-200 mb-2">Mejora a Premium</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5 px-1 leading-relaxed">
            Accede a IA, predicciones, exportación y más.
          </p>
          <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold py-2.5 rounded-xl transition-colors">
            Actualizar
          </button>
        </div>
        
        <button className="flex items-center gap-3 text-slate-500 hover:text-slate-700 dark:text-slate-400 hover:dark:text-slate-200 transition-colors text-base font-semibold mt-6 px-2 w-full">
          <Icon icon="solar:logout-2-outline" className="text-xl" />
          Cerrar Sesión
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
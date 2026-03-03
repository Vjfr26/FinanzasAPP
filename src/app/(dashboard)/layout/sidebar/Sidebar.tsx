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
    return <p className="text-xs font-bold text-muted-foreground uppercase mt-6 mb-2 px-4">{item.heading}</p>;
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
      <Icon icon={item.icon} className="text-xl" />
      <span className="font-medium text-sm">{item.name}</span>
    </Link>
  );
};

const Sidebar = ({ onClose }: { onClose?: () => void }) => {
  const pathname = usePathname();

  return (
    <aside className="bg-background border-r border-border h-screen w-64 flex flex-col sticky top-0">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">
            <Icon icon="solar:chart-2-bold" className="text-xl" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">FinanzasAPP</span>
        </Link>
      </div>

      <SimpleBar className="flex-1 overflow-x-hidden">
        <div className="px-3">
          {SidebarContent.map((section, idx) => (
            <div key={idx} className="mb-4">
              {section.heading && (
                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2 px-3 tracking-widest opacity-50">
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

      <div className="p-4 border-t border-border">
        <div className="bg-primary/5 rounded-xl p-4 border border-primary/10">
          <p className="text-xs font-bold text-primary mb-1 uppercase tracking-tighter">Versión Pro</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Accede a reportes avanzados e IA financiera.</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
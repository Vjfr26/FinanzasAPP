"use client";

import * as Primitive from "@radix-ui/react-dropdown-menu";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const Menu = Primitive.Root;
export const MenuTrigger = Primitive.Trigger;

export const MenuContent = ({ className, ...props }: ComponentProps<typeof Primitive.Content>) => (
  <Primitive.Portal>
    <Primitive.Content align="end" sideOffset={6} className={cn("z-50 min-w-52 rounded-xl border bg-card p-1.5 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0", className)} {...props} />
  </Primitive.Portal>
);

export const MenuItem = ({ className, ...props }: ComponentProps<typeof Primitive.Item>) => (
  <Primitive.Item className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground", className)} {...props} />
);

export const MenuSeparator = () => <Primitive.Separator className="my-1.5 h-px bg-border" />;

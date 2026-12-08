"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** A main-navigation link. The current page is teal and underlined, not just coloured. */
export function NavLink({ href, className, ...props }: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const current = pathname === href;
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center px-3 text-button font-semibold no-underline",
        current ? "text-teal underline underline-offset-[6px]" : "text-ink hover:text-teal",
        className,
      )}
      {...props}
    />
  );
}

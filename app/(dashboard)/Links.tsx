"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/nav-items";
import LinkPending from "./LinkPending";

export default function Links({ items, label }: { items: NavItem[]; label: string }) {
    const pathname = usePathname();

    return (
        <nav className="flex flex-col gap-1" aria-label={label}>
            {items.map(n => {
                const isActive = n.href === pathname || pathname.startsWith(n.href + '/');

                return (
                    <Link
                        className={`sidebar-link flex items-center justify-between gap-2 ${isActive ? "is-active" : ""}`}
                        key={n.href}
                        href={n.href}
                        aria-current={isActive ? (n.href === pathname ? "page" : "location") : undefined}
                    >
                        {n.label}
                        <LinkPending />
                    </Link>
                );
            })}
        </nav>
    );
}

"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/nav-items";
import LinkPending from "./LinkPending";

export default function Links({ role, onNavigate }: { role: string; onNavigate?: () => void }) {
    const pathname = usePathname();

    return (
        <nav className="sidebar-nav" aria-label="Разделы Sprout">
            {navItems.filter(n => n.role === role || n.role === "all").map(n => {
                const isActive = n.href === pathname || pathname.startsWith(n.href + '/');

                return (
                    <Link
                        className={`sidebar-link flex items-center justify-between gap-2 ${isActive ? "is-active" : ""}`}
                        key={n.href}
                        href={n.href}
                        onNavigate={onNavigate}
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

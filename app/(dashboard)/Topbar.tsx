"use client"

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { navItems, teacherNavItems } from "@/lib/nav-items";

export default function Topbar({ menu, account }: { menu: React.ReactNode; account: React.ReactNode }) {
    const pathname = usePathname();
    const current = [...navItems, ...teacherNavItems].find(n => n.href === pathname || pathname.startsWith(n.href + '/'));
    const details = useRef<HTMLDetailsElement>(null);

    function closeMenu() {
        if (details.current) details.current.open = false;
    }

    return (
        <header className="topbar">
            <div className="flex min-w-0 items-center gap-2">
                <details ref={details} className="md:hidden" onKeyDown={event => {
                    if (event.key === "Escape" && details.current?.open) {
                        closeMenu();
                        details.current.querySelector("summary")?.focus();
                    }
                }}>
                    <summary className="btn-ghost list-none px-2.5 [&::-webkit-details-marker]:hidden">Меню</summary>
                    <div
                        className="absolute inset-x-0 top-full z-20 grid max-h-[calc(100dvh-4rem)] gap-3 overflow-y-auto border-b border-border bg-surface p-4 shadow-[var(--shadow-card)]"
                        onClick={event => {
                            if (event.target instanceof Element && event.target.closest("a")) closeMenu();
                        }}
                    >
                        {menu}
                    </div>
                </details>
                <span className="topbar-title truncate">{current?.label ?? "Sprout"}</span>
            </div>
            <div className="flex items-center gap-3">{account}</div>
        </header>
    );
}

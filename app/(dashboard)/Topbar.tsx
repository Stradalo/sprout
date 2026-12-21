"use client"

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/nav-items";
import Links from "./Links";
import LogoutButton from "./LogoutButton";

export default function Topbar({ email, role }: { email: string | null; role: string }) {
    const pathname = usePathname();
    const current = navItems.find(n => n.href === pathname || pathname.startsWith(n.href + '/'));
    const menu = useRef<HTMLDetailsElement>(null);

    function closeMenu() {
        if (menu.current) menu.current.open = false;
    }

    return (
        <header className="topbar">
            <div className="flex min-w-0 items-center gap-2">
                <details ref={menu} className="md:hidden" onKeyDown={event => {
                    if (event.key === "Escape" && menu.current?.open) {
                        closeMenu();
                        menu.current.querySelector("summary")?.focus();
                    }
                }}>
                    <summary className="btn-ghost list-none px-2.5 [&::-webkit-details-marker]:hidden">Меню</summary>
                    <div className="absolute inset-x-0 top-full z-20 grid max-h-[calc(100dvh-4rem)] gap-3 overflow-y-auto border-b border-border bg-surface p-4 shadow-[var(--shadow-card)]">
                        <Links role={role} onNavigate={closeMenu} />
                        <LogoutButton />
                    </div>
                </details>
                <span className="topbar-title truncate">{current?.label ?? "Sprout"}</span>
            </div>
            <div className="flex items-center gap-3">
                {email && <span className="hidden max-w-48 truncate text-sm text-muted lg:inline">{email}</span>}
                <span className="role-badge">{role === "teacher" ? "Учитель" : "Ученик"}</span>
            </div>
        </header>
    );
}

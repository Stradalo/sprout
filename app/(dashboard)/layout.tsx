import { Suspense } from "react";
import { getRole, getUser } from "@/lib/auth";
import { navItems, teacherNavItems } from "@/lib/nav-items";
import LogoutButton from "./LogoutButton";
import Links from "./Links";
import Topbar from "./Topbar";

async function TeacherLinks() {
    if (await getRole() !== "teacher") return null;

    return (
        <div className="space-y-1 border-t border-border pt-4">
            <p className="px-3 pb-1 text-xs text-muted">Преподавателю</p>
            <Links items={teacherNavItems} label="Разделы преподавателя" />
        </div>
    );
}

async function Account() {
    const [user, role] = await Promise.all([getUser(), getRole()]);

    return (
        <>
            {user?.email && <span className="hidden max-w-48 truncate text-sm text-muted lg:inline">{user.email}</span>}
            <span className="role-badge">{role === "teacher" ? "Учитель" : "Ученик"}</span>
        </>
    );
}

// Waits for nothing itself, so the frame and the page's skeleton show at once.
export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
    const menu = (
        <>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
                <Links items={navItems} label="Разделы Sprout" />
                <Suspense><TeacherLinks /></Suspense>
            </div>
            <LogoutButton />
        </>
    );

    return (
        <div className="flex min-h-screen">
            <aside className="sidebar max-md:hidden">
                <span className="sidebar-brand"><img className="h-10 w-10" src="/logo.svg" alt=""/> Sprout</span>
                {menu}
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <Topbar menu={menu} account={<Suspense><Account /></Suspense>} />
                <main className="flex-1 px-4 py-5 sm:px-6 md:p-8">{children}</main>
            </div>
        </div>
    );
}

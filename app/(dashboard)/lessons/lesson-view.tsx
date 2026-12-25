import Link from "next/link";
import type { LessonKind } from "@/lib/lesson-blocks";
import LessonKinds from "./lesson-kinds";

export type LessonLink = { href: string, title: string };

type Props = {
    title: string,
    description: string,
    section?: string | null,
    kinds: LessonKind[],
    grades?: string,
    badge?: React.ReactNode,
    back?: LessonLink | null,
    previous?: LessonLink,
    next?: LessonLink,
    children: React.ReactNode,
    footer?: React.ReactNode,
}

// Shared frame of every lesson: a teacher's lesson and a built-in interactive
// one differ only in the blocks passed as children.
export default function LessonView({
    title, description, section, kinds, grades, badge, children, footer, previous, next,
    back = { href: "/lessons", title: "Все уроки" },
}: Props) {
    // A lone interactive is a full-width workspace, reading needs a narrower column.
    const wide = kinds.length === 1 && kinds[0] === "material";

    return (
        <article className={`mx-auto space-y-6 ${wide ? "max-w-7xl" : "max-w-4xl"}`}>
            <header className="space-y-3">
                <nav aria-label="Путь к уроку" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                    {back && <Link className="hover:text-foreground hover:underline" href={back.href}>← {back.title}</Link>}
                    {section && <span>{back && "/ "}{section}</span>}
                </nav>
                <h1 className="page-title text-3xl text-balance">{title}</h1>
                {description && <p className="max-w-3xl leading-relaxed text-muted">{description}</p>}
                <div className="flex flex-wrap gap-2">
                    <LessonKinds kinds={kinds} />
                    {grades && <span className="badge-muted">{grades}</span>}
                    {badge}
                </div>
            </header>

            {children}

            {(previous || next) && (
                <nav aria-label="Соседние уроки" className="grid gap-3 sm:grid-cols-2">
                    {previous && (
                        <Link className="card-link space-y-1" href={previous.href}>
                            <span className="block text-xs text-muted">← Предыдущий</span>
                            <span className="block font-medium text-foreground">{previous.title}</span>
                        </Link>
                    )}
                    {next && (
                        <Link className="card-link space-y-1 sm:col-start-2 sm:text-right" href={next.href}>
                            <span className="block text-xs text-muted">Следующий →</span>
                            <span className="block font-medium text-foreground">{next.title}</span>
                        </Link>
                    )}
                </nav>
            )}

            {footer}
        </article>
    );
}

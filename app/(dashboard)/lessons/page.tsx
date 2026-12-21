import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import createServerClient from "@/lib/supabase/server";
import type { Lesson } from "@/lib/types";
import LinkPending from "@/app/(dashboard)/LinkPending";
import MathMaterials from "./math-materials";

export const metadata: Metadata = { title: "Уроки | Sprout" };

type LessonSummary = Pick<Lesson, "id" | "module_id" | "title" | "description" | "youtube_id">;

async function LessonModules() {
    const supabase = await createServerClient();
    const [{ data: modules, error: modulesError }, { data: lessons, error: lessonsError }] = await Promise.all([
        supabase.from("modules").select("id, title").order("sort_order"),
        supabase.from("lessons").select("id, module_id, title, description, youtube_id").eq("published", true).order("created_at"),
    ]);
    if (modulesError || lessonsError) {
        console.error("Modules or lesson error:", modulesError?.message ?? lessonsError?.message);
        return <p className="text-sm text-muted">Не удалось загрузить уроки преподавателей.</p>;
    }

    if (!lessons.length) {
        return <p className="text-sm text-muted">Здесь появятся уроки преподавателей.</p>;
    }

    const knownModules = new Set(modules.map(module => module.id));
    const grouped = new Map<string | null, LessonSummary[]>();
    for (const lesson of lessons) {
        const key = lesson.module_id && knownModules.has(lesson.module_id) ? lesson.module_id : null;
        const group = grouped.get(key) ?? [];
        group.push(lesson);
        grouped.set(key, group);
    }

    const sections = [...modules, { id: null, title: "Уроки без модуля" }];
    return sections.map(({ id, title }) => {
        const items = grouped.get(id);
        if (!items?.length) return null;
        return (
            <div className="space-y-2" key={id ?? "without-module"}>
                <h3 className="font-semibold">{title}</h3>
                <ul className="space-y-2">
                    {items.map(lesson => (
                        <li key={lesson.id}>
                            <Link href={`/lessons/${lesson.id}`} className="card-link flex items-center justify-between gap-3">
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-medium text-foreground">{lesson.title}</p>
                                        {lesson.youtube_id && <span className="badge-muted">С видео</span>}
                                    </div>
                                    {lesson.description && <p className="text-sm text-muted">{lesson.description}</p>}
                                </div>
                                <LinkPending />
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        );
    });
}

export default function Lessons() {
    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <header className="space-y-3">
                <h1 className="page-title">Уроки</h1>
                <nav aria-label="Разделы уроков" className="flex flex-wrap gap-2">
                    <a className="btn-ghost border border-border bg-surface" href="#teacher-lessons">Уроки преподавателей</a>
                    <a className="btn-ghost border border-border bg-surface" href="#materials">Интерактивные материалы</a>
                </nav>
            </header>
            <section id="teacher-lessons" aria-labelledby="teacher-lessons-title" className="scroll-mt-5 space-y-4">
                <h2 id="teacher-lessons-title" className="section-title">Уроки преподавателей</h2>
                <Suspense fallback={<p className="text-sm text-muted" role="status">Загрузка уроков…</p>}>
                    <LessonModules />
                </Suspense>
            </section>
            <MathMaterials />
        </div>
    );
}

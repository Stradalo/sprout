import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import createServerClient from "@/lib/supabase/server";
import { lessonKinds, parseLessonBlocks } from "@/lib/lesson-blocks";
import { formulaAtlas, materialGroups, mathMaterials, mathResourcePath } from "@/lib/math-resources";
import LinkPending from "@/app/(dashboard)/LinkPending";
import Catalog, { type CatalogLesson, type CatalogSection } from "./catalog";

export const metadata: Metadata = { title: "Уроки | Sprout" };

// Interactive lessons ship with the app, so they are listed even when the
// database is unavailable.
const builtInSections: CatalogSection[] = materialGroups.map(group => ({
    id: group.id,
    title: group.title,
    lessons: mathMaterials.filter(material => material.group === group.id).map(material => ({
        href: mathResourcePath(material.slug),
        title: material.title,
        description: material.description,
        kinds: ["material"],
    })),
}));

async function LessonCatalog() {
    const supabase = await createServerClient();
    const [{ data: modules, error: modulesError }, { data: lessons, error: lessonsError }] = await Promise.all([
        supabase.from("modules").select("id, title").order("sort_order"),
        supabase.from("lessons").select("id, module_id, title, description, content, youtube_id").eq("published", true).order("created_at"),
    ]);

    if (modulesError || lessonsError) {
        console.error("Modules or lesson error:", modulesError?.message ?? lessonsError?.message);
        return (
            <>
                <p className="form-error" role="alert">Не удалось загрузить уроки преподавателей.</p>
                <Catalog sections={builtInSections} />
            </>
        );
    }

    const knownModules = new Set(modules.map(module => module.id));
    const grouped = new Map<string | null, CatalogLesson[]>();
    for (const lesson of lessons) {
        const key = lesson.module_id && knownModules.has(lesson.module_id) ? lesson.module_id : null;
        const group = grouped.get(key) ?? [];
        group.push({
            href: `/lessons/${lesson.id}`,
            title: lesson.title,
            description: lesson.description ?? "",
            kinds: lessonKinds(parseLessonBlocks(lesson.content, lesson.youtube_id)),
        });
        grouped.set(key, group);
    }

    const sections = [
        ...modules.map(({ id, title }) => ({ id, title, lessons: grouped.get(id) ?? [] })),
        { id: "without-module", title: "Уроки без модуля", lessons: grouped.get(null) ?? [] },
        ...builtInSections,
    ];

    return <Catalog sections={sections} />;
}

export default function Lessons() {
    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <h1 className="page-title">Уроки</h1>

            <Link className="card-link flex items-center justify-between gap-4 border-brand-200 bg-brand-50 p-5" href={mathResourcePath(formulaAtlas.slug)}>
                <span className="space-y-1">
                    <span className="section-title block">{formulaAtlas.title}</span>
                    <span className="block text-sm leading-relaxed text-muted">{formulaAtlas.description}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-xl text-foreground"><LinkPending /><span aria-hidden="true">→</span></span>
            </Link>

            <Suspense fallback={<p className="text-sm text-muted" role="status">Загрузка уроков…</p>}>
                <LessonCatalog />
            </Suspense>
        </div>
    );
}

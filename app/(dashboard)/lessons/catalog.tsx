"use client";

import Link from "next/link";
import { useState } from "react";
import { LESSON_KIND_LABELS, type LessonKind } from "@/lib/lesson-blocks";
import LinkPending from "../LinkPending";
import LessonKinds from "./lesson-kinds";

export type CatalogLesson = { href: string, title: string, description: string, kinds: LessonKind[] };
export type CatalogSection = { id: string, title: string, lessons: CatalogLesson[] };

const FILTERS = ["all", "video", "material", "text"] as const;

function normalize(value: string) {
    return value.toLowerCase().replaceAll("ё", "е").trim();
}

export default function Catalog({ sections }: { sections: CatalogSection[] }) {
    const [kind, setKind] = useState<typeof FILTERS[number]>("all");
    const [search, setSearch] = useState("");

    const query = normalize(search);
    const found = sections.map(section => ({
        ...section,
        lessons: section.lessons.filter(lesson => normalize(`${section.title} ${lesson.title} ${lesson.description}`).includes(query)),
    }));
    const all = found.flatMap(section => section.lessons);
    const visible = found
        .map(section => ({ ...section, lessons: section.lessons.filter(lesson => kind === "all" || lesson.kinds.includes(kind)) }))
        .filter(section => section.lessons.length > 0);

    return (
        <div className="space-y-8">
            <div className="flex flex-wrap items-center gap-3">
                <input
                    type="search"
                    className="input sm:max-w-xs"
                    placeholder="Найти урок"
                    aria-label="Найти урок"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                />
                <div role="group" aria-label="Вид урока" className="flex flex-wrap gap-1">
                    {FILTERS.map(filter => (
                        <button
                            type="button"
                            key={filter}
                            aria-pressed={kind === filter}
                            className={kind === filter ? "btn bg-brand-100 text-brand-700" : "btn-ghost"}
                            onClick={() => setKind(filter)}
                        >
                            {filter === "all" ? "Все" : LESSON_KIND_LABELS[filter]}
                            <span className="text-xs tabular-nums opacity-70">
                                {filter === "all" ? all.length : all.filter(lesson => lesson.kinds.includes(filter)).length}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {visible.map(section => (
                <section className="space-y-3" key={section.id} aria-labelledby={`section-${section.id}`}>
                    <h2 className="section-title" id={`section-${section.id}`}>{section.title}</h2>
                    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {section.lessons.map(lesson => (
                            <li key={lesson.href}>
                                <Link
                                    href={lesson.href}
                                    className="card-link flex h-full flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
                                >
                                    <span className="flex items-start justify-between gap-3">
                                        <span className="min-w-0 font-semibold text-foreground">{lesson.title}</span>
                                        <LinkPending />
                                    </span>
                                    <span className="flex-1 text-sm leading-relaxed text-muted">{lesson.description}</span>
                                    <span className="flex flex-wrap gap-2"><LessonKinds kinds={lesson.kinds} /></span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            {visible.length === 0 && (
                <p className="empty-state text-muted" role="status">Ничего не нашлось. Измените запрос или вид урока.</p>
            )}
        </div>
    );
}

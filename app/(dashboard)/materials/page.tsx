import type { Metadata } from "next";
import Link from "next/link";
import { formulaAtlas, materialGroups, mathMaterials } from "@/lib/math-resources";
import LinkPending from "../LinkPending";

export const metadata: Metadata = {
    title: "Материалы | Sprout",
    description: "Интерактивные материалы по математике для 10 класса: графики, 3D-модели, анимации и задачи.",
};

export default function MaterialsPage() {
    return (
        <div className="mx-auto max-w-7xl space-y-7">
            <header className="space-y-3">
                <h1 className="page-title">Материалы по математике</h1>
                <nav aria-label="Темы материалов" className="flex flex-wrap gap-2">
                    {materialGroups.map(group => (
                        <a className="btn-ghost border border-border bg-surface" key={group.id} href={`#${group.id}`}>{group.title}</a>
                    ))}
                    <Link className="btn-ghost border border-border bg-surface" href="/tests">Тесты Sprout</Link>
                </nav>
            </header>

            <Link className="card-link flex items-center justify-between gap-4 border-brand-200 bg-brand-50 p-5" href="/atlas">
                <div className="space-y-2">
                    <span className="badge-muted">{formulaAtlas.grades}</span>
                    <h2 className="section-title">{formulaAtlas.title}</h2>
                    <p className="text-sm leading-relaxed text-muted">{formulaAtlas.description}</p>
                </div>
                <span className="shrink-0 text-xl text-foreground" aria-hidden="true">→</span>
            </Link>

            {materialGroups.map(group => (
                <section className="scroll-mt-5 space-y-3" key={group.id} id={group.id} aria-labelledby={`group-${group.id}`}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="section-title" id={`group-${group.id}`}>{group.title}</h2>
                        <span className="text-sm text-muted">10 класс</span>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {mathMaterials.filter(material => material.group === group.id).map(material => (
                            <Link
                                className="card-link flex h-full flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
                                href={`/materials/${material.slug}`}
                                key={material.slug}
                            >
                                <h3 className="font-semibold text-foreground">{material.title}</h3>
                                <p className="flex-1 text-sm leading-relaxed text-muted">{material.description}</p>
                                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                                    Открыть <span aria-hidden="true">→</span>
                                    <LinkPending />
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}

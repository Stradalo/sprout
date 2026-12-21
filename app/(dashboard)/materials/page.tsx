import type { Metadata } from "next";
import Link from "next/link";
import { materialGroups, mathMaterials } from "@/lib/math-resources";
import LinkPending from "../LinkPending";

export const metadata: Metadata = {
    title: "Материалы | Sprout",
    description: "Интерактивные материалы по математике для 10 класса: графики, 3D-модели, анимации и задачи.",
};

export default function MaterialsPage() {
    return (
        <div className="space-y-8">
            <div className="space-y-3">
                <span className="badge-success">10 класс · 9 материалов</span>
                <h1 className="page-title">Интерактивные материалы</h1>
                <p className="max-w-3xl text-sm leading-relaxed text-muted">
                    Выберите тему, чтобы исследовать графики, работать с 3D-моделями и решать задачи прямо в Sprout.
                    Для повторения формул откройте{" "}
                    <Link className="text-brand-700 underline underline-offset-4" href="/atlas">атлас формул</Link>.
                </p>
                <p className="text-sm text-muted">Материалы для самостоятельной работы. Результаты не передаются в оценки Sprout.</p>
            </div>

            {materialGroups.map(group => (
                <section className="space-y-3" key={group.id} aria-labelledby={`group-${group.id}`}>
                    <h2 className="section-title" id={`group-${group.id}`}>{group.title}</h2>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {mathMaterials.filter(material => material.group === group.id).map(material => (
                            <Link
                                className="card-link flex h-full flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
                                href={`/materials/${material.slug}`}
                                key={material.slug}
                            >
                                <h3 className="font-semibold text-foreground">{material.title}</h3>
                                <p className="flex-1 text-sm leading-relaxed text-muted">{material.description}</p>
                                <span className="flex items-center justify-between gap-3 text-sm font-medium text-brand-700">
                                    Открыть материал <span aria-hidden="true">→</span>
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

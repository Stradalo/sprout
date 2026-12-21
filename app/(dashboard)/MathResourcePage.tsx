import Link from "next/link";
import { formulaAtlas, materialGroups, mathMaterials, mathResourcePath, type MathResource } from "@/lib/math-resources";
import ResourceViewer from "./ResourceViewer";

export default function MathResourcePage({ resource }: { resource: MathResource }) {
    const group = mathMaterials.find(material => material.slug === resource.slug)?.group;
    const section = materialGroups.find(section => section.id === group);
    const relatedMaterials = mathMaterials.filter(material => material.group === group && material.slug !== resource.slug);

    return (
        <article className="mx-auto max-w-7xl space-y-5">
            <div className="space-y-3">
                <nav aria-label="Путь к материалу" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                    <Link className="hover:text-foreground hover:underline" href="/lessons#materials">← Все материалы</Link>
                    {section && <span> / {section.title}</span>}
                </nav>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h1 className="page-title">{resource.title}</h1>
                    <span className="badge-muted">{resource.grades}</span>
                </div>
                <p className="max-w-3xl text-sm leading-relaxed text-muted">{resource.description}</p>
            </div>

            <ResourceViewer key={resource.slug} resource={resource} />

            <nav aria-label="Продолжить изучение" className="flex flex-wrap gap-2">
                {relatedMaterials.map(material => (
                    <Link className="btn-ghost border border-border bg-surface" key={material.slug} href={mathResourcePath(material.slug)}>
                        {material.title}
                    </Link>
                ))}
                {resource.slug !== formulaAtlas.slug && (
                    <Link className="btn-ghost border border-border bg-surface" href={mathResourcePath(formulaAtlas.slug)}>
                        {formulaAtlas.title}
                    </Link>
                )}
                <Link className="btn-ghost border border-border bg-surface" href="/tests">Тесты Sprout</Link>
            </nav>
        </article>
    );
}

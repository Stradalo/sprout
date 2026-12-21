import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMathMaterial } from "@/lib/math-resources";
import ResourceViewer from "../../ResourceViewer";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const material = getMathMaterial(slug);
    if (!material) notFound();

    return {
        title: `${material.title} | Sprout`,
        description: material.description,
    };
}

export default async function MaterialPage({ params }: Props) {
    const { slug } = await params;
    const material = getMathMaterial(slug);
    if (!material) notFound();

    return (
        <div className="space-y-6">
            <Link className="btn-ghost" href="/materials">← Все материалы</Link>
            <div className="space-y-3">
                <span className="badge-success">{material.grades}</span>
                <h1 className="page-title">{material.title}</h1>
                <p className="max-w-3xl text-sm leading-relaxed text-muted">{material.description}</p>
            </div>
            <ResourceViewer key={material.slug} resource={material} />
        </div>
    );
}

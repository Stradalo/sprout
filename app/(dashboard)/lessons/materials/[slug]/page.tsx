import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMathResource } from "@/lib/math-resources";
import MathResourcePage from "../../../MathResourcePage";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const material = getMathResource(slug);
    if (!material) notFound();

    return {
        title: `${material.title} | Sprout`,
        description: material.description,
    };
}

export default async function MaterialPage({ params }: Props) {
    const { slug } = await params;
    const material = getMathResource(slug);
    if (!material) notFound();

    return <MathResourcePage resource={material} />;
}

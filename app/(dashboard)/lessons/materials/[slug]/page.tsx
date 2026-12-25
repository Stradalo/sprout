import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMathResource, materialGroups, mathMaterials, mathResourcePath } from "@/lib/math-resources";
import ResourceViewer from "@/app/(dashboard)/ResourceViewer";
import LessonTests, { LessonTestsLink } from "../../lesson-tests";
import LessonView from "../../lesson-view";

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

function materialLink(index: number) {
    const material = mathMaterials[index];
    return material && { href: mathResourcePath(material.slug), title: material.title };
}

export default async function MaterialPage({ params }: Props) {
    const { slug } = await params;
    const resource = getMathResource(slug);
    if (!resource) notFound();

    // The atlas is a reference book outside the sequence of lessons.
    const position = mathMaterials.findIndex(material => material.slug === slug);
    const group = materialGroups.find(({ id }) => id === mathMaterials[position]?.group);

    return (
        <LessonView
            title={resource.title}
            description={resource.description}
            section={group?.title}
            kinds={["material"]}
            grades={resource.grades}
            badge={<Suspense><LessonTestsLink slug={resource.slug} /></Suspense>}
            previous={position === -1 ? undefined : materialLink(position - 1)}
            next={position === -1 ? undefined : materialLink(position + 1)}
        >
            <ResourceViewer key={resource.slug} resource={resource} syncRoute />
            <Suspense>
                <LessonTests slug={resource.slug} />
            </Suspense>
        </LessonView>
    );
}

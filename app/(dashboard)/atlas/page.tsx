import type { Metadata } from "next";
import { formulaAtlas } from "@/lib/math-resources";
import ResourceViewer from "../ResourceViewer";

export const metadata: Metadata = {
    title: "Атлас формул | Sprout",
    description: formulaAtlas.description,
};

export default function AtlasPage() {
    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <span className="badge-success">{formulaAtlas.grades}</span>
                <h1 className="page-title">{formulaAtlas.title}</h1>
                <p className="max-w-3xl text-sm leading-relaxed text-muted">{formulaAtlas.description}</p>
            </div>
            <ResourceViewer resource={formulaAtlas} />
        </div>
    );
}

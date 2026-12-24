"use client";

import { useState } from "react";
import { atlasTopicTitle } from "@/lib/atlas-topics";
import { getMathResource, mathResourcePath } from "@/lib/math-resources";
import ResourceViewer from "../ResourceViewer";

// An interactive material inside a lesson. It is a whole site of its own, so it
// loads only once the reader starts it and never pushes the lesson text away.
export default function MaterialBlock({ slug, topic }: { slug: string, topic?: string }) {
    const [open, setOpen] = useState(false);
    const resource = getMathResource(slug);

    if (!resource) return null;

    const topicTitle = topic && atlasTopicTitle(topic);

    return (
        <section className="card space-y-4" aria-label={topicTitle ?? resource.title}>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <div className="min-w-0 flex-1 basis-64 space-y-1">
                    <p className="text-xs font-medium text-brand-700">{topicTitle ? resource.title : "Интерактив"}</p>
                    <h2 className="font-semibold text-foreground">{topicTitle ?? resource.title}</h2>
                    <p className="text-sm text-muted">
                        {topicTitle ? "Формулы, схема, теория и пример по теме." : resource.description}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <a className="btn-ghost" href={mathResourcePath(slug, topic)} target="_blank">Отдельной вкладкой</a>
                    <button type="button" className={open ? "btn-ghost border border-border" : "btn-primary"} aria-expanded={open} onClick={() => setOpen(!open)}>
                        {open ? "Свернуть" : "Открыть здесь"}
                    </button>
                </div>
            </div>
            {open && <ResourceViewer resource={resource} topic={topic} />}
        </section>
    );
}

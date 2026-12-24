import type { LessonBlock } from "@/lib/lesson-blocks";
import LessonContent from "./lesson-content";
import MaterialBlock from "./material-block";

export function LessonVideo({ youtubeId, title }: { youtubeId: string, title: string }) {
    return (
        <figure className="space-y-2">
            <div className="card overflow-hidden p-0">
                <iframe
                    title={`Видео: ${title}`}
                    className="block aspect-video w-full"
                    src={`https://www.youtube.com/embed/${youtubeId}`}
                    allow="fullscreen; picture-in-picture; encrypted-media"
                    loading="lazy"
                />
            </div>
            <figcaption className="text-right text-sm">
                <a
                    className="text-muted underline underline-offset-4 hover:text-foreground"
                    href={`https://www.youtube.com/watch?v=${youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Открыть на YouTube
                </a>
            </figcaption>
        </figure>
    );
}

// The one place that knows how a block looks. The student page, the teacher's
// preview and the editor all go through it, so they cannot drift apart.
export function LessonBlockView({ block, title }: { block: LessonBlock, title: string }) {
    if (block.type === "video") return <LessonVideo youtubeId={block.youtubeId} title={title} />;
    if (block.type === "material") return <MaterialBlock slug={block.slug} topic={block.topic} />;

    return (
        <div className="card sm:px-8 sm:py-5">
            <LessonContent content={block.text} />
        </div>
    );
}

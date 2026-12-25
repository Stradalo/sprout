import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import createServerClient from "@/lib/supabase/server"
import { lessonKinds, parseLessonBlocks } from "@/lib/lesson-blocks";
import type { Lesson } from "@/lib/types";
import CommentThread, { CommentThreadLoading } from "@/app/(dashboard)/comments/comment-thread";
import { LessonBlockView } from "../lesson-blocks";
import LessonView from "../lesson-view";

type LessonWithModule = Lesson & { modules: { title: string } | null };
type Props = { params: Promise<{ id: string }> };

const getLesson = cache(async (id: string): Promise<LessonWithModule | null> => {
    const supabase = await createServerClient()

    const { data } = await supabase
        .from('lessons')
        .select('*, modules(title)')
        .eq('id', id)
        .eq('published', true)
        .maybeSingle();

    return data
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const lesson = await getLesson(id);

    return { title: `${lesson?.title ?? "Урок не найден"} | Sprout` };
}

export default async function LessonPage({ params }: Props) {
    const [{ id }, supabase] = await Promise.all([params, createServerClient()]);
    // The whole list, so that it need not wait to learn this lesson's module.
    const [lesson, { data: lessons }] = await Promise.all([
        getLesson(id),
        supabase.from('lessons').select('id, title, module_id').eq('published', true).order('created_at'),
    ]);

    if (lesson === null) {
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Урок не найден</p>
                <Link href="/lessons" className="btn-ghost">Ко всем урокам</Link>
            </div>
        )
    }

    const siblings = (lessons ?? []).filter(sibling => sibling.module_id === lesson.module_id)
    const links = siblings.map(sibling => ({ id: sibling.id, href: `/lessons/${sibling.id}`, title: sibling.title }));
    const position = links.findIndex(link => link.id === lesson.id);
    const blocks = parseLessonBlocks(lesson.content, lesson.youtube_id);

    return (
        <LessonView
            title={lesson.title}
            description={lesson.description}
            section={lesson.modules?.title}
            kinds={lessonKinds(blocks)}
            previous={links[position - 1]}
            next={position === -1 ? undefined : links[position + 1]}
            footer={
                <Suspense fallback={<CommentThreadLoading title="Вопросы к уроку" />}>
                    <CommentThread target={{ type: "lesson", id: lesson.id }} title="Вопросы к уроку" />
                </Suspense>
            }
        >
            {blocks.map((block, index) => <LessonBlockView block={block} title={lesson.title} key={index} />)}
        </LessonView>
    );
}

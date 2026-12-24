import type { Metadata } from "next";
import { cache } from "react";
import createServerClient from "@/lib/supabase/server"
import { lessonKinds, parseLessonBlocks } from "@/lib/lesson-blocks";
import type { Lesson } from "@/lib/types";
import CommentThread from "@/app/(dashboard)/comments/comment-thread";
import { LessonBlockView } from "../lesson-blocks";
import LessonView from "../lesson-view";

type Props = { params: Promise<{ id: string }> };

const getLesson = cache(async (id: string): Promise<Lesson | null> => {
    const supabase = await createServerClient()

    const { data } = await supabase
        .from('lessons')
        .select('*')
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
    const { id } = await params;
    const lesson = await getLesson(id);

    if (lesson === null) {
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Ничего не найдено</p>
            </div>
        )
    }

    const supabase = await createServerClient()
    const siblingsQuery = supabase.from('lessons').select('id, title').eq('published', true)

    const [{ data: siblings }, { data: currentModule }] = await Promise.all([
        (lesson.module_id ? siblingsQuery.eq('module_id', lesson.module_id) : siblingsQuery.is('module_id', null)).order('created_at'),
        lesson.module_id
            ? supabase.from('modules').select('title').eq('id', lesson.module_id).maybeSingle()
            : { data: null },
    ]);

    const links = (siblings ?? []).map(sibling => ({ id: sibling.id, href: `/lessons/${sibling.id}`, title: sibling.title }));
    const position = links.findIndex(link => link.id === lesson.id);
    const blocks = parseLessonBlocks(lesson.content, lesson.youtube_id);

    return (
        <LessonView
            title={lesson.title}
            description={lesson.description}
            section={currentModule?.title}
            kinds={lessonKinds(blocks)}
            previous={links[position - 1]}
            next={position === -1 ? undefined : links[position + 1]}
            footer={<CommentThread target={{ type: "lesson", id: lesson.id }} title="Вопросы к уроку" />}
        >
            {blocks.map((block, index) => <LessonBlockView block={block} title={lesson.title} key={index} />)}
        </LessonView>
    );
}

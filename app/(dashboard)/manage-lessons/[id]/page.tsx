import createServerClient from "@/lib/supabase/server"
import { lessonKinds, parseLessonBlocks } from "@/lib/lesson-blocks";
import { LessonBlockView } from "@/app/(dashboard)/lessons/lesson-blocks";
import LessonView from "@/app/(dashboard)/lessons/lesson-view";
import Link from "next/link";

export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const supabase = await createServerClient()

    const { data: lesson, error} = await supabase
        .from('lessons')
        .select('*')
        .eq('id', id)
        .single();

    if (lesson === null || error) {
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Ничего не найдено</p>
            </div>
        )
    }

    const blocks = parseLessonBlocks(lesson.content, lesson.youtube_id);

    return (
        <LessonView
            title={lesson.title}
            description={lesson.description}
            kinds={lessonKinds(blocks)}
            back={{ href: "/manage-lessons", title: "Мои уроки" }}
            footer={<Link className="btn-primary" href={`/manage-lessons/${lesson.id}/edit`}>Изменить урок</Link>}
        >
            {blocks.map((block, index) => <LessonBlockView block={block} title={lesson.title} key={index} />)}
        </LessonView>
    );
}

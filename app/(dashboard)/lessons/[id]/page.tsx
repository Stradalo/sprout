import createServerClient from "@/lib/supabase/server"
import CommentThread from "@/app/(dashboard)/comments/comment-thread";
import LessonContent from "../lesson-content";
import Link from "next/link";

export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const supabase = await createServerClient()

    const { data: lesson, error} = await supabase
        .from('lessons')
        .select('*')
        .eq('id', id)
        .eq('published', true)
        .single();

    if (lesson === null || error) {
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Ничего не найдено</p>
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <Link href="/lessons" className="text-sm text-muted hover:text-foreground hover:underline">← Все уроки</Link>
            <div>
                <h1 className="page-title">{ lesson.title }</h1>
                <p className="mt-2 text-muted">{ lesson.description }</p>
            </div>
            {lesson.content && (
                <div className="card">
                    <LessonContent content={lesson.content} />
                </div>
            )}

            {lesson.youtube_id && (
                <section className="space-y-3" aria-labelledby="lesson-video">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 id="lesson-video" className="section-title">Видео к уроку</h2>
                        <a className="text-sm text-muted underline hover:text-foreground"
                            href={`https://www.youtube.com/watch?v=${encodeURIComponent(lesson.youtube_id)}`}
                            target="_blank" rel="noopener noreferrer">
                            Открыть на YouTube
                        </a>
                    </div>
                    <div className="card overflow-hidden p-0">
                        <iframe title={`Видео к уроку «${lesson.title}»`} className="block aspect-video w-full"
                            src={`https://www.youtube.com/embed/${encodeURIComponent(lesson.youtube_id)}`}
                            loading="lazy" allowFullScreen />
                    </div>
                </section>
            )}

            <CommentThread target={{ type: "lesson", id: lesson.id }} title="Вопросы к уроку" />
        </div>
    );
}

import createServerClient from "@/lib/supabase/server"
import LessonEditor from "../../lesson-editor";
import { requireTeacher, requireUser } from "@/lib/auth";

export default async function EditLesson({ params }: { params: Promise<{ id: string }> }) {
    const [{ id }, user, supabase] = await Promise.all([params, requireUser(), createServerClient()])

    const [, { data: lesson, error }, { data: modules, error: moduleErrors }] = await Promise.all([
        requireTeacher(),
        supabase.from('lessons').select('*').eq('id', id).maybeSingle(),
        supabase.from('modules').select('id, title').order('sort_order'),
    ])

    if (lesson === null || error || lesson.author_id !== user.id || moduleErrors) {
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Ничего не найдено</p>
            </div>
        )
    }

    return <LessonEditor lesson={lesson} modules={modules} />;
}

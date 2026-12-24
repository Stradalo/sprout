import createServerClient from "@/lib/supabase/server"
import LessonEditor from "../../lesson-editor";
import { redirect } from "next/navigation";

export default async function EditLesson({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params

    const supabase = await createServerClient()

    const { data: { user } } = await supabase.auth.getUser()

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user?.id)
        .maybeSingle()

    const role = profile?.role ?? 'student'

    if (role !== 'teacher') {
        return redirect('/')
    }

    const { data: lesson, error} = await supabase
        .from('lessons')
        .select('*')
        .eq('id', id)
        .maybeSingle();

    const { data: modules, error: moduleErrors } = await supabase
        .from('modules')
        .select('id, title')
        .order('sort_order');

    if (lesson === null || error || lesson.author_id !== user?.id || moduleErrors) {
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Ничего не найдено</p>
            </div>
        )
    }

    return <LessonEditor lesson={lesson} modules={modules} />;
}

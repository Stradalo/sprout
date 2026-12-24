import type { Metadata } from "next";
import createServerClient from "@/lib/supabase/server"
import { redirect } from "next/navigation";
import LessonEditor from "../lesson-editor";

export const metadata: Metadata = { title: "Новый урок | Sprout" };

export default async function NewLesson() {
    const supabase = await createServerClient()

    const { data: { user } } = await supabase.auth.getUser()

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user?.id)
        .maybeSingle()

    if (profile?.role !== 'teacher') {
        return redirect('/')
    }

    const { data: modules, error } = await supabase
        .from('modules')
        .select('id, title')
        .order('sort_order');

    if (error) {
        return (
            <div className="empty-state">
                <span className="empty-state-icon">⚠️</span>
                <p className="empty-state-title">Не удалось загрузить модули</p>
            </div>
        )
    }

    return <LessonEditor modules={modules} />;
}

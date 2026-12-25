import type { Metadata } from "next";
import createServerClient from "@/lib/supabase/server"
import { requireTeacher } from "@/lib/auth";
import LessonEditor from "../lesson-editor";

export const metadata: Metadata = { title: "Новый урок | Sprout" };

export default async function NewLesson() {
    const supabase = await createServerClient()

    const [, { data: modules, error }] = await Promise.all([
        requireTeacher(),
        supabase.from('modules').select('id, title').order('sort_order'),
    ])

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

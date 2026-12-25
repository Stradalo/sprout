import type { Metadata } from "next";
import { requireTeacher } from "@/lib/auth";
import createServerClient from "@/lib/supabase/server"
import createAdminClient from "@/lib/supabase/admin"
import type { AttemptItem } from "../AttemptList";
import ResultsSearch from "./results-search";

export const metadata: Metadata = { title: "Результаты учеников | Sprout" };

export default async function StudentResults() {
    const supabase = await createServerClient()

    const [, { data: attempts, error }, { data: userList, error: errorUsers }] = await Promise.all([
        requireTeacher(),
        // RLS already limits this to attempts on tests this teacher authored,
        // plus the teacher's own.
        supabase
            .from('attempts')
            .select('*, tests(title)')
            .order('created_at', { ascending: false })
            .returns<(Omit<AttemptItem, "title"> & { student_id: string, tests: { title: string } | null })[]>(),
        // profiles stores no name or email, so student identity comes from auth,
        // which only the service-role key can read. A student never sees it:
        // requireTeacher above stops the page before anything renders.
        createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ])

    if (error) {
        console.error("Attempts failed:", error)
        return <p className="form-error">Не удалось загрузить результаты. Обновите страницу.</p>
    }

    if (errorUsers) {
        console.error("Users failed:", errorUsers)
    }

    const emails = new Map(userList.users.map(student => [student.id, student.email]))

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <h1 className="page-title">Результаты учеников</h1>
            {attempts.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-state-icon">🎓</span>
                    <p className="empty-state-title">Пока никто не проходил ваши тесты</p>
                </div>
            ) : (
                <ResultsSearch attempts={attempts.map(a => ({
                    ...a,
                    title: a.tests?.title ?? "Тест",
                    student: emails.get(a.student_id) ?? a.student_id,
                }))} />
            )}
        </div>
    );
}

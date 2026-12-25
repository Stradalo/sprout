import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import createServerClient from "@/lib/supabase/server"
import AttemptList, { type AttemptItem } from "../AttemptList";

export const metadata: Metadata = { title: "Мои результаты | Sprout" };

export default async function MyResults() {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    // RLS also shows a teacher the attempts on their tests, hence the filter.
    const { data: attempts, error } = await supabase
        .from('attempts')
        .select('*, tests(title)')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .returns<(Omit<AttemptItem, "title"> & { tests: { title: string } | null })[]>()

    if (error) {
        console.error("Attempts failed:", error)
        return <p className="form-error">Не удалось загрузить результаты. Обновите страницу.</p>
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <h1 className="page-title">Мои результаты</h1>
            {attempts.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-state-icon">📊</span>
                    <p className="empty-state-title">Вы пока не проходили тесты</p>
                    <Link href="/tests" className="btn-primary mt-2">Перейти к тестам</Link>
                </div>
            ) : (
                <AttemptList attempts={attempts.map(a => ({ ...a, title: a.tests?.title ?? "Тест" }))} />
            )}
        </div>
    );
}

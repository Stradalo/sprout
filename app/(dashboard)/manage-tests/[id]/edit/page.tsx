import createServerClient from "@/lib/supabase/server"
import Link from "next/link"
import { requireTeacher, requireUser } from "@/lib/auth"
import UpdateTestForm from "./update-test-form"

export default async function EditTest({ params }: { params: Promise<{ id: string }> }) {
    const [{ id }, user, supabase] = await Promise.all([params, requireUser(), createServerClient()])

    const [, { data: test, error }] = await Promise.all([
        requireTeacher(),
        supabase
            .from('tests')
            .select('*')
            .eq('id', id)
            .eq('author_id', user.id)
            .maybeSingle(),
    ])

    if (test === null || error) {
        console.error("Error while loading test:", error)
        return(
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Ничего не найдено</p>
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div className="space-y-2">
                <Link href={`/manage-tests/${id}`} className="text-sm text-muted hover:text-foreground hover:underline">← К вопросам теста</Link>
                <h1 className="page-title">Название и описание</h1>
            </div>
            <div className="card">
                <UpdateTestForm test={test}/>
            </div>
        </div>
    );
}

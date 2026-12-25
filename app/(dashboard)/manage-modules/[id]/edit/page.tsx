import createServerClient from "@/lib/supabase/server"
import UpdateModuleForm from "./update-module-form";
import Link from "next/link";
import { requireTeacher } from "@/lib/auth";

export default async function EditModule({ params }: { params: Promise<{ id: string }> }) {
    const [{ id }, supabase] = await Promise.all([params, createServerClient()])

    const [, { data: module, error }] = await Promise.all([
        requireTeacher(),
        supabase.from('modules').select('*').eq('id', id).maybeSingle(),
    ])

    if (module === null || error) {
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
                <Link href="/manage-modules" className="text-sm text-muted hover:text-foreground hover:underline">← Модули</Link>
                <h1 className="page-title">Изменение модуля</h1>
            </div>
            <div className="card">
                <UpdateModuleForm module={module}/>
            </div>
        </div>
    );
}

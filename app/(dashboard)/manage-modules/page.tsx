import createServerClient from "@/lib/supabase/server";
import { requireTeacher } from "@/lib/auth";
import { ModuleForm } from "./module-form";
import { deleteModule } from "./action";
import Link from "next/link";
import SubmitButton from "@/app/(dashboard)/SubmitButton";

export default async function ManageModules() {
    const supabase = await createServerClient()

    const [, { data: modules, error: moduleErrors }] = await Promise.all([
        requireTeacher(),
        supabase.from('modules').select('*').order('sort_order', { ascending: true }),
    ])

    if (moduleErrors) {
        return (
            <div className="empty-state">
                <span className="empty-state-icon">⚠️</span>
                <p className="empty-state-title">Возникла ошибка</p>
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-3xl space-y-8">
            <div className="space-y-1">
                <h1 className="page-title">Модули</h1>
                <p className="text-sm text-muted">Разделы, по которым ваши уроки разложены в списке «Уроки».</p>
            </div>

            {modules.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-state-icon">📚</span>
                    <p className="empty-state-title">Вы пока не создавали модули</p>
                </div>
            ) : (
                <ul className="space-y-2">
                    { modules.map(m =>
                        <li className="card flex items-center justify-between gap-4" key={m.id}>
                            <span className="font-medium text-foreground">{ m.title }</span>
                            <div className="flex items-center gap-2">
                                <Link className="btn-ghost" href={`/manage-modules/${m.id}/edit`}>Изменить</Link>
                                <form action={deleteModule}>
                                    <input
                                        type="hidden"
                                        value={m.id}
                                        name="id"
                                    />
                                    <SubmitButton className="btn-ghost hover:text-danger-600" pendingLabel="Удаляем…" confirm={`Удалить модуль «${m.title}»? Уроки останутся, но уже без модуля.`}>Удалить</SubmitButton>
                                </form>
                            </div>
                        </li>
                    )}
                </ul>
            )}

            <div className="card">
                <h2 className="section-title mb-4">Новый модуль</h2>
                <ModuleForm/>
            </div>
        </div>
    );
}

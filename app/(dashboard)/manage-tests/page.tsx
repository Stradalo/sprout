import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacher, requireUser } from "@/lib/auth";
import { countLabel } from "@/lib/results";
import createServerClient from "@/lib/supabase/server"
import type { Test } from "@/lib/types";
import { setTestPublished } from "./action";
import LinkPending from "@/app/(dashboard)/LinkPending";
import SubmitButton from "@/app/(dashboard)/SubmitButton";

export const metadata: Metadata = { title: "Мои тесты | Sprout" };

export default async function ManageTests() {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const [, { data: tests, error }] = await Promise.all([
        requireTeacher(),
        supabase
            .from('tests')
            .select('*, questions(count)')
            .eq("author_id", user.id)
            // Drafts first: they are what is still being worked on.
            .order('published')
            .order('title')
            .returns<(Test & { questions: { count: number }[] })[]>(),
    ])

    if (error) {
        console.error("Tests failed:", error.message)
        return <p className="form-error">Не удалось загрузить тесты. Обновите страницу.</p>;
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="page-title">Мои тесты</h1>
                <Link className="btn-primary" href="/manage-tests/new">Новый тест</Link>
            </div>

            {tests.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-state-icon">🧪</span>
                    <p className="empty-state-title">Вы пока не создавали тесты</p>
                </div>
            ) : (
                <ul className="space-y-2">
                    {tests.map(t =>
                        <li className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3" key={ t.id }>
                            <div className="min-w-0 space-y-0.5">
                                <Link href={`/manage-tests/${t.id}`} className="inline-flex items-center gap-2 font-medium text-foreground hover:text-brand-700">
                                    { t.title }
                                    <LinkPending />
                                </Link>
                                <p className="text-sm text-muted">{ countLabel(t.questions[0]?.count ?? 0, ["вопрос", "вопроса", "вопросов"]) }</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={t.published ? "badge-success" : "badge-muted"}>
                                    { t.published ? "Опубликован" : "Черновик" }
                                </span>
                                <form action={setTestPublished}>
                                    <input type="hidden" value={t.id} name="id" />
                                    <input type="hidden" value={String(!t.published)} name="published" />
                                    <SubmitButton className="btn-ghost" pendingLabel="Сохраняем…">
                                        { t.published ? "Снять с публикации" : "Опубликовать" }
                                    </SubmitButton>
                                </form>
                            </div>
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
}

import Link from "next/link";
import { requireTeacher, requireUser } from "@/lib/auth";
import { countLabel } from "@/lib/results";
import createServerClient from "@/lib/supabase/server"
import type { CorrectAnswer, QuestionWithOptions, Test } from "@/lib/types";
import { QUESTION_TYPE_LABELS } from "@/lib/utils";
import { deleteTest, setTestPublished } from "../action";
import { deleteQuestion, moveQuestion } from "./action";
import QuestionForm from "./question-form";
import SubmitButton from "@/app/(dashboard)/SubmitButton";

type TestWithQuestions = Test & { questions: (QuestionWithOptions & { correct_answers: CorrectAnswer[] })[] }

export default async function ManageTest({ params }: { params: Promise<{ id: string }> }) {
    const [{ id }, user, supabase] = await Promise.all([params, requireUser(), createServerClient()])

    const [, { data: test, error }] = await Promise.all([
        requireTeacher(),
        supabase
            .from('tests')
            .select('*, questions(*, options(*), correct_answers(*))')
            .eq('id', id)
            .eq('author_id', user.id)
            .order('sort_order', { referencedTable: 'questions' })
            .order('sort_order', { referencedTable: 'questions.options' })
            .maybeSingle<TestWithQuestions>(),
    ])

    if (error || test === null) {
        console.error("Test failed:", error)
        return (
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Тест не найден</p>
                <Link href="/manage-tests" className="btn-ghost">К моим тестам</Link>
            </div>
        )
    }

    const { questions } = test

    return (
        <div className="mx-auto max-w-4xl space-y-8">
            <header className="space-y-3">
                <Link href="/manage-tests" className="text-sm text-muted hover:text-foreground hover:underline">← Мои тесты</Link>
                <div className="flex flex-wrap items-center gap-3">
                    <h1 className="page-title">{ test.title }</h1>
                    <span className={test.published ? "badge-success" : "badge-muted"}>
                        { test.published ? "Опубликован" : "Черновик" }
                    </span>
                </div>
                {test.description && <p className="text-muted">{ test.description }</p>}
                <div className="flex flex-wrap items-center gap-2">
                    <form action={setTestPublished}>
                        <input type="hidden" value={test.id} name="id" />
                        <input type="hidden" value={String(!test.published)} name="published" />
                        <SubmitButton className={test.published ? "btn-ghost border border-border" : "btn-primary"} pendingLabel="Сохраняем…">
                            { test.published ? "Снять с публикации" : "Опубликовать" }
                        </SubmitButton>
                    </form>
                    <Link href={`/manage-tests/${test.id}/edit`} className="btn-ghost">Название и описание</Link>
                    <form action={deleteTest}>
                        <input type="hidden" value={test.id} name="id" />
                        <SubmitButton
                            className="btn-ghost hover:text-danger-600"
                            pendingLabel="Удаляем…"
                            confirm={`Удалить тест «${test.title}»? Вопросы и результаты учеников пропадут насовсем.`}
                        >
                            Удалить тест
                        </SubmitButton>
                    </form>
                </div>
            </header>

            <section className="space-y-4">
                <h2 className="section-title">
                    { questions.length === 0 ? "Вопросов пока нет" : countLabel(questions.length, ["вопрос", "вопроса", "вопросов"]) }
                </h2>
                {questions.length > 0 && (
                    <ol className="space-y-3">
                        {questions.map((q, index) => {
                            const correct = new Set(q.correct_answers.map(answer => answer.option_id))
                            const shortAnswer = q.correct_answers.find(answer => answer.short_answer !== null)?.short_answer
                            const hasKey = q.question_type === 'short_answer' ? shortAnswer !== undefined : q.options.some(o => correct.has(o.id))

                            return (
                                <li className="card space-y-3" key={ q.id }>
                                    <div className="flex items-start justify-between gap-4">
                                        <h3 className="font-medium text-foreground">{ index + 1 }. { q.question }</h3>
                                        <span className="badge-muted shrink-0">
                                            { QUESTION_TYPE_LABELS[q.question_type] ?? q.question_type }
                                        </span>
                                    </div>
                                    {q.question_type === 'short_answer' ? (
                                        shortAnswer !== undefined && <p className="text-sm text-muted">Ответ: <span className="font-medium text-brand-700">{ shortAnswer }</span></p>
                                    ) : (
                                        <ul className="space-y-1 text-sm">
                                            {q.options.map(o =>
                                                <li className={correct.has(o.id) ? "font-medium text-brand-700" : "text-muted"} key={ o.id }>
                                                    <span className="inline-block w-5" aria-hidden="true">{ correct.has(o.id) ? "✓" : "" }</span>
                                                    { o.option }
                                                    { correct.has(o.id) && <span className="sr-only"> (правильный)</span> }
                                                </li>
                                            )}
                                        </ul>
                                    )}
                                    {!hasKey && <p className="form-error">Не указан правильный ответ: вопрос засчитается как ошибка всем.</p>}
                                    <div className="flex flex-wrap items-center gap-1">
                                        <Link href={`/manage-tests/${test.id}/questions/${q.id}/edit`} className="btn-ghost">Изменить</Link>
                                        {(["up", "down"] as const).map(direction =>
                                            (direction === "up" ? index > 0 : index < questions.length - 1) && (
                                                <form action={moveQuestion} key={direction}>
                                                    <input type="hidden" value={q.id} name="id" />
                                                    <input type="hidden" value={test.id} name="test_id" />
                                                    <input type="hidden" value={direction} name="direction" />
                                                    <SubmitButton className="btn-ghost" title={direction === "up" ? "Переместить выше" : "Переместить ниже"}>
                                                        { direction === "up" ? "↑" : "↓" }
                                                    </SubmitButton>
                                                </form>
                                            )
                                        )}
                                        <form action={deleteQuestion}>
                                            <input type="hidden" value={q.id} name="id" />
                                            <input type="hidden" value={test.id} name="test_id" />
                                            <SubmitButton className="btn-ghost hover:text-danger-600" pendingLabel="Удаляем…" confirm="Удалить этот вопрос?">Удалить</SubmitButton>
                                        </form>
                                    </div>
                                </li>
                            )
                        })}
                    </ol>
                )}
            </section>

            <section className="card">
                <h2 className="section-title mb-4">Новый вопрос</h2>
                <QuestionForm testId={test.id} />
            </section>
        </div>
    );
}

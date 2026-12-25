import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getMathResource, mathResourcePath } from "@/lib/math-resources";
import { percentOf } from "@/lib/results";
import createServerClient from "@/lib/supabase/server"
import type { Attempt, AttemptAnswer, QuestionWithOptions, Test } from "@/lib/types";
import CommentThread, { CommentThreadLoading } from "@/app/(dashboard)/comments/comment-thread";
import LocalTime from "@/app/(dashboard)/LocalTime";

type AttemptWithTest = Attempt & {
    attempt_answers: AttemptAnswer[],
    tests: (Test & { questions: QuestionWithOptions[] }) | null,
}

function answerText(question: QuestionWithOptions, answer: AttemptAnswer | undefined) {
    if (question.question_type === 'short_answer') return answer?.short_answer?.trim() || null
    return question.options.filter(o => answer?.option_ids.includes(o.id)).map(o => o.option).join("; ") || null
}

export default async function AttemptResult({ params }: { params: Promise<{ id: string, attemptId: string }> }) {
    const [{ id, attemptId }, user, supabase] = await Promise.all([params, requireUser(), createServerClient()])

    // RLS limits this to the student who made the attempt and the author of the test.
    const { data: attempt, error } = await supabase
        .from('attempts')
        .select('*, attempt_answers(*), tests(*, questions(*, options(*)))')
        .eq('id', attemptId)
        .eq('test_id', id)
        .order('sort_order', { referencedTable: 'tests.questions' })
        .order('sort_order', { referencedTable: 'tests.questions.options' })
        .maybeSingle<AttemptWithTest>()

    if (error || attempt === null) {
        console.error("Attempt failed:", error)
        return (
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Результат не найден</p>
                <Link href="/my-results" className="btn-ghost">К моим результатам</Link>
            </div>
        )
    }

    const test = attempt.tests
    const isOwn = attempt.student_id === user.id
    const answers = new Map(attempt.attempt_answers.map(answer => [answer.question_id, answer]))
    const lesson = getMathResource(test?.material_slug ?? "")

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <header className="card space-y-3">
                <div className="space-y-1">
                    <h1 className="page-title">{ test?.title ?? "Результат" }</h1>
                    <p className="text-foreground">
                        Правильных ответов: { attempt.score } из { attempt.total } ({ percentOf(attempt) }%)
                    </p>
                    <p className="text-sm text-muted"><LocalTime value={attempt.created_at} /></p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isOwn ? (
                        <>
                            <Link href={`/tests/${id}`} className="btn-primary">Пройти ещё раз</Link>
                            {lesson && <Link href={mathResourcePath(lesson.slug)} className="btn-ghost">Повторить занятие</Link>}
                            <Link href="/tests" className="btn-ghost">К списку тестов</Link>
                        </>
                    ) : (
                        <Link href="/students-results" className="btn-ghost">← К результатам учеников</Link>
                    )}
                </div>
            </header>

            {test !== null && test.questions.length > 0 && (
                <ol className="space-y-2">
                    {test.questions.map((q, index) => {
                        const answer = answers.get(q.id)
                        const text = answerText(q, answer)

                        return (
                            <li className="card flex items-start justify-between gap-4" key={ q.id }>
                                <div className="min-w-0 space-y-1 text-sm">
                                    <p className="text-foreground">{ index + 1 }. { q.question }</p>
                                    <p className="text-muted">
                                        { text === null ? "Без ответа" : <>{ isOwn ? "Ваш ответ" : "Ответ ученика" }: { text }</> }
                                    </p>
                                </div>
                                <span className={`shrink-0 ${answer?.is_correct ? "badge-success" : "badge-danger"}`}>
                                    { answer?.is_correct ? "Верно" : "Неверно" }
                                </span>
                            </li>
                        )
                    })}
                </ol>
            )}

            <Suspense fallback={<CommentThreadLoading title="Обсуждение работы" />}>
                <CommentThread target={{ type: "attempt", id: attempt.id }} title="Обсуждение работы" />
            </Suspense>
        </div>
    );
}

import { Suspense } from "react";
import Link from "next/link";
import { getRole, requireUser } from "@/lib/auth";
import { getMathResource, mathResourcePath } from "@/lib/math-resources";
import createServerClient from "@/lib/supabase/server"
import type { QuestionWithOptions, Test } from "@/lib/types";
import TakeTestForm from "./take-test-form";
import CommentThread, { CommentThreadLoading } from "@/app/(dashboard)/comments/comment-thread";

export default async function TakeTest({ params }: { params: Promise<{ id: string }> }) {
    const [{ id }, user, supabase] = await Promise.all([params, requireUser(), createServerClient()])

    const [role, { data: test, error }, { data: attempts }] = await Promise.all([
        getRole(),
        supabase
            .from('tests')
            .select('*, questions(*, options(*))')
            .eq('id', id)
            .eq('published', true)
            .order('sort_order', { referencedTable: 'questions' })
            .order('sort_order', { referencedTable: 'questions.options' })
            .maybeSingle<Test & { questions: QuestionWithOptions[] }>(),
        supabase.from('attempts').select('id').eq('test_id', id).eq('student_id', user.id).limit(1),
    ])

    if (error || test === null) {
        console.error("Test failed:", error)
        return (
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Тест не найден</p>
                <Link href="/tests" className="btn-ghost">Ко всем тестам</Link>
            </div>
        )
    }

    const lesson = getMathResource(test.material_slug ?? "")

    // The thread is open once the student has taken the test, so nobody can
    // read the answers out of it while still working on it. RLS enforces the
    // same rule; this only decides whether to render the section.
    const canDiscuss = role === 'teacher' || (attempts?.length ?? 0) > 0

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <header className="space-y-2">
                <Link href="/tests" className="text-sm text-muted hover:text-foreground hover:underline">← Все тесты</Link>
                <h1 className="page-title">{ test.title }</h1>
                {test.description && <p className="text-muted">{ test.description }</p>}
                {lesson && (
                    <Link href={mathResourcePath(lesson.slug)} className="inline-block text-sm text-brand-700 hover:underline">
                        Повторить занятие «{ lesson.title }»
                    </Link>
                )}
            </header>

            {test.questions.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-state-icon">❓</span>
                    <p className="empty-state-title">В этом тесте пока нет вопросов</p>
                </div>
            ) : (
                <TakeTestForm testId={test.id} userId={user.id} questions={test.questions} />
            )}

            {canDiscuss && (
                <Suspense fallback={<CommentThreadLoading title="Обсуждение теста" />}>
                    <CommentThread target={{ type: "test", id: test.id }} title="Обсуждение теста" />
                </Suspense>
            )}
        </div>
    );
}

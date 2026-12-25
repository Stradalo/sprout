import createServerClient from "@/lib/supabase/server"
import { requireTeacher, requireUser } from "@/lib/auth"
import type { CorrectAnswer, QuestionWithOptions } from "@/lib/types"
import Link from "next/link"
import UpdateQuestionForm from "./update-question-form"
import OptionForm from "./option-form"
import OptionRow from "./option-row"
import ShortAnswerForm from "./short-answer-form"

export default async function EditQuestion({ params }: { params: Promise<{ id: string, questionId: string }> }) {
    const [{ id, questionId }, user, supabase] = await Promise.all([params, requireUser(), createServerClient()])

    const [, { data: question, error }] = await Promise.all([
        requireTeacher(),
        supabase
            .from('questions')
            .select('*, options(*), correct_answers(*), tests!inner(title, author_id)')
            .eq('id', questionId)
            .eq('test_id', id)
            .eq('tests.author_id', user.id)
            .order('sort_order', { referencedTable: 'options' })
            .maybeSingle<QuestionWithOptions & { correct_answers: CorrectAnswer[], tests: { title: string } }>(),
    ])

    if (error || question === null) {
        console.error("Error while loading question:", error)
        return (
            <div className="empty-state">
                <span className="empty-state-icon">🔍</span>
                <p className="empty-state-title">Вопрос не найден</p>
                <Link href="/manage-tests" className="btn-ghost">К моим тестам</Link>
            </div>
        )
    }

    const { options, correct_answers: correctAnswers } = question
    const isShortAnswer = question.question_type === 'short_answer'
    const correctOptionIds = new Set(correctAnswers.map(c => c.option_id).filter(Boolean))
    const shortAnswer = correctAnswers.find(c => c.short_answer !== null)?.short_answer ?? ""

    return (
        <div className="mx-auto max-w-2xl space-y-6">
            <div className="space-y-2">
                <Link href={`/manage-tests/${id}`} className="text-sm text-muted hover:text-foreground hover:underline">← { question.tests.title }</Link>
                <h1 className="page-title">Изменение вопроса</h1>
            </div>
            <div className="card">
                <UpdateQuestionForm question={question} />
            </div>

            {isShortAnswer ? (
                <div className="card space-y-4">
                    <h2 className="section-title">Правильный ответ</h2>
                    <ShortAnswerForm questionId={question.id} shortAnswer={shortAnswer} />
                    {options.length > 0 && (
                        <>
                            <p className="text-sm text-muted">
                                Тип вопроса — короткий ответ, поэтому эти варианты не используются. Их можно удалить.
                            </p>
                            <ul className="space-y-3">
                                {options.map((o, index) =>
                                    <OptionRow
                                        option={o}
                                        isCorrect={correctOptionIds.has(o.id)}
                                        isFirst={index === 0}
                                        isLast={index === options.length - 1}
                                        key={o.id}
                                    />
                                )}
                            </ul>
                        </>
                    )}
                </div>
            ) : (
                <div className="card space-y-4">
                    <h2 className="section-title">Варианты ответа</h2>
                    <p className="text-sm text-muted">
                        { question.question_type === 'single'
                            ? "Отметьте один правильный вариант."
                            : "Отметьте все правильные варианты." }
                    </p>

                    {options.length === 0 ? (
                        <p className="text-sm text-muted">Пока нет ни одного варианта ответа.</p>
                    ) : (
                        <>
                            <ul className="space-y-3">
                                {options.map((o, index) =>
                                    <OptionRow
                                        option={o}
                                        isCorrect={correctOptionIds.has(o.id)}
                                        isFirst={index === 0}
                                        isLast={index === options.length - 1}
                                        key={o.id}
                                    />
                                )}
                            </ul>
                            {correctOptionIds.size === 0 && (
                                <p className="form-error">Не отмечен ни один правильный вариант</p>
                            )}
                        </>
                    )}

                    <OptionForm questionId={question.id} />
                </div>
            )}
        </div>
    );
}

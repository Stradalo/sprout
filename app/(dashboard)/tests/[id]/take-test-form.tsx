"use client"

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { QuestionWithOptions } from "@/lib/types";
import { submitAttempt } from "./action";
import SubmitButton from "@/app/(dashboard)/SubmitButton";

type Answers = Record<string, string[]>

function readAnswers(form: HTMLFormElement, questions: QuestionWithOptions[]): Answers {
    const data = new FormData(form)
    return Object.fromEntries(questions.map(q => [
        q.id,
        data.getAll(`q_${q.id}`).map(String).filter(value => value.trim() !== ""),
    ]))
}

export default function TakeTestForm({ testId, userId, questions }: { testId: string, userId: string, questions: QuestionWithOptions[] }) {
    const [state, submit, pending] = useActionState(submitAttempt, { message: "" })
    const [answers, setAnswers] = useState<Answers>({})
    const formRef = useRef<HTMLFormElement>(null)
    // Kept in this tab only, so that a reload or a look at the lesson costs nothing.
    const draftKey = `sprout:test:${userId}:${testId}`

    const isAnswered = (questionId: string) => (answers[questionId]?.length ?? 0) > 0
    const answered = questions.filter(q => isAnswered(q.id)).length

    useEffect(() => {
        const form = formRef.current
        if (!form) return

        try {
            const draft: Answers = JSON.parse(sessionStorage.getItem(draftKey) ?? "{}")
            for (const field of form.querySelectorAll<HTMLInputElement>("input[name^=q_]")) {
                const values = draft[field.name.slice(2)] ?? []
                if (field.type === "text") field.value ||= values[0] ?? ""
                else field.checked ||= values.includes(field.value)
            }
        } catch {
            // A draft is a convenience, the test works without it.
        }
        // One event, so the counter goes through the same path as a real answer.
        form.dispatchEvent(new Event("input", { bubbles: true }))
        // Also after a failed attempt: handing in had dropped the draft.
    }, [draftKey, state])

    function handleInput() {
        if (!formRef.current) return
        const next = readAnswers(formRef.current, questions)
        setAnswers(next)
        try {
            sessionStorage.setItem(draftKey, JSON.stringify(next))
        } catch {}
    }

    // Sent by hand: a form action would clear every answer when saving fails.
    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (pending) return

        const form = event.currentTarget
        const missed = questions.flatMap((q, index) => isAnswered(q.id) ? [] : [index])

        if (missed.length > 0 && !window.confirm(`Нет ответа на вопросы: ${missed.map(index => index + 1).join(", ")}. Всё равно завершить тест?`)) {
            const field = form.querySelector<HTMLInputElement>(`[name="q_${questions[missed[0]].id}"]`)
            field?.focus({ preventScroll: true })
            field?.closest("fieldset")?.scrollIntoView({ block: "center" })
            return
        }

        const data = new FormData(form)
        // Handed in, so the next try starts from a clean form.
        try {
            sessionStorage.removeItem(draftKey)
        } catch {}
        startTransition(() => submit(data))
    }

    return (
        <form className="space-y-4" onSubmit={handleSubmit} onInput={handleInput} ref={formRef}>
            <input type="hidden" value={testId} name="test_id" />
            {questions.map((q, index) =>
                <fieldset className="card space-y-3" key={ q.id } disabled={pending}>
                    {/* A legend would sit on the border of the card. */}
                    <legend className="sr-only">Вопрос { index + 1 }. { q.question }</legend>
                    <div className="space-y-1" aria-hidden="true">
                        <p className="section-title">{ index + 1 }. { q.question }</p>
                        { q.question_type === 'multiple' && <p className="text-sm text-muted">Можно выбрать несколько ответов</p> }
                    </div>
                    { q.question_type === 'short_answer' ? (
                        <input
                            aria-label="Ваш ответ"
                            autoComplete="off"
                            className="input"
                            placeholder="Напишите ответ"
                            name={`q_${q.id}`}
                            type="text"
                            // Enter in a text field would hand in the whole test.
                            onKeyDown={event => { if (event.key === "Enter") event.preventDefault() }}
                        />
                    ) : (
                        <div className="space-y-2">
                            {q.options.map(o =>
                                <label
                                    className="flex cursor-pointer items-center gap-3 rounded-card border border-border px-3 py-2.5 text-foreground transition-colors hover:border-brand-500 has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-500"
                                    key={ o.id }
                                >
                                    <input
                                        className="checkbox shrink-0"
                                        type={ q.question_type === 'single' ? 'radio' : 'checkbox' }
                                        name={`q_${q.id}`}
                                        value={o.id}
                                    />
                                    { o.option }
                                </label>
                            )}
                        </div>
                    )}
                </fieldset>
            )}
            <div className="card sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 py-3">
                <p className="text-sm text-muted" aria-live="polite">Отвечено { answered } из { questions.length }</p>
                { state.message && <p className="form-error" role="alert">{ state.message }</p> }
                <SubmitButton pending={pending} pendingLabel="Проверяем…">Завершить тест</SubmitButton>
            </div>
        </form>
    )
}

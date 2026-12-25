"use client"

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { QUESTION_TYPE_LABELS } from "@/lib/utils";
import { createQuestion } from "./action";
import SubmitButton from "@/app/(dashboard)/SubmitButton";

type OptionDraft = { id: number, text: string, isCorrect: boolean }

const emptyOptions = () => Array.from({ length: 4 }, (_, id): OptionDraft => ({ id, text: "", isCorrect: false }))

// The question, its options and the answer key are written and sent together.
export default function QuestionForm({ testId }: { testId: string }) {
    const [type, setType] = useState("single")
    const [question, setQuestion] = useState("")
    const [shortAnswer, setShortAnswer] = useState("")
    const [options, setOptions] = useState(emptyOptions)
    const questionRef = useRef<HTMLTextAreaElement>(null)

    const [state, submit, pending] = useActionState(async (...args: Parameters<typeof createQuestion>) => {
        const result = await createQuestion(...args)
        if (result.success) {
            // The type stays: questions of one kind usually come in a row.
            setQuestion("")
            setShortAnswer("")
            setOptions(emptyOptions())
        }
        return result
    }, { message: "" })

    useEffect(() => {
        if (state.success) questionRef.current?.focus()
    }, [state])

    const isSingle = type === "single"

    function change(id: number, values: Partial<OptionDraft>) {
        setOptions(current => current.map(option => option.id === id
            ? { ...option, ...values }
            : isSingle && values.isCorrect ? { ...option, isCorrect: false } : option))
    }

    function changeType(next: string) {
        setType(next)
        // Only one mark can survive the switch to a single answer.
        if (next === "single") {
            setOptions(current => {
                const first = current.find(option => option.isCorrect)
                return current.map(option => ({ ...option, isCorrect: option === first }))
            })
        }
    }

    // Sent by hand: a form action would clear the fields when saving fails.
    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (pending) return

        const data = new FormData()
        data.set("test_id", testId)
        data.set("question", question)
        data.set("question_type", type)
        data.set("short_answer", shortAnswer)
        options.forEach((option, index) => {
            data.append("option", option.text)
            if (option.isCorrect) data.append("correct", String(index))
        })
        startTransition(() => submit(data))
    }

    return (
        <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Locked while saving: the fields are cleared afterwards. */}
            <fieldset className="space-y-4" disabled={pending}>
                <div className="field">
                    <label className="label" htmlFor="question">Вопрос</label>
                    <textarea
                        id="question"
                        ref={questionRef}
                        className="input field-sizing-content"
                        placeholder="Напишите вопрос"
                        rows={2}
                        value={question}
                        onChange={event => setQuestion(event.target.value)}
                    />
                </div>
                <div className="field">
                    <label className="label" htmlFor="question_type">Тип вопроса</label>
                    <select id="question_type" className="select" value={type} onChange={event => changeType(event.target.value)}>
                        {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) =>
                            <option value={value} key={value}>{ label }</option>
                        )}
                    </select>
                </div>

                {type === "short_answer" ? (
                    <div className="field">
                        <label className="label" htmlFor="new_short_answer">Правильный ответ</label>
                        <input
                            id="new_short_answer"
                            className="input"
                            placeholder="Например, 12"
                            type="text"
                            value={shortAnswer}
                            onChange={event => setShortAnswer(event.target.value)}
                        />
                    </div>
                ) : (
                    <fieldset className="space-y-2">
                        <legend className="label mb-1.5">
                            { isSingle ? "Варианты: отметьте правильный" : "Варианты: отметьте все правильные" }
                        </legend>
                        {options.map((option, index) =>
                            <div className="flex items-center gap-3" key={option.id}>
                                <input
                                    className="checkbox shrink-0"
                                    type={isSingle ? "radio" : "checkbox"}
                                    name="new_correct"
                                    aria-label={`Вариант ${index + 1} правильный`}
                                    checked={option.isCorrect}
                                    onChange={event => change(option.id, { isCorrect: event.target.checked })}
                                />
                                <input
                                    className="input"
                                    type="text"
                                    aria-label={`Вариант ${index + 1}`}
                                    placeholder={`Вариант ${index + 1}`}
                                    value={option.text}
                                    onChange={event => change(option.id, { text: event.target.value })}
                                />
                            </div>
                        )}
                        <button
                            type="button"
                            className="btn-ghost px-2 py-1"
                            onClick={() => setOptions(current => [...current, { id: current.length, text: "", isCorrect: false }])}
                        >
                            + Ещё вариант
                        </button>
                    </fieldset>
                )}
            </fieldset>

            { state.message && <p className="form-error" role="alert">{ state.message }</p> }
            { state.success && <p className="form-notice" role="status">Вопрос добавлен. Можно писать следующий.</p> }
            <SubmitButton pending={pending} pendingLabel="Создаём…">Добавить вопрос</SubmitButton>
        </form>
    )
}

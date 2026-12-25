"use server"

import { OptionFormState, QuestionFormState, ShortAnswerFormState } from "@/lib/types";
import { requireUser } from "@/lib/auth";
import createServerClient from "@/lib/supabase/server"
import { revalidatePath } from "next/cache";

const QUESTION_TYPES = ["single", "multiple", "short_answer"]

type Client = Awaited<ReturnType<typeof createServerClient>>

function readText(formData: FormData, name: string) {
    return String(formData.get(name) ?? "").trim()
}

async function ownsTest(supabase: Client, userId: string, testId: string) {
    const { data: test, error } = await supabase
        .from('tests')
        .select('id')
        .eq('id', testId)
        .eq('author_id', userId)
        .maybeSingle()

    if (error || test === null) {
        console.error("ownsTest failed: test not found or user is not the author", error)
        return false
    }

    return true
}

async function ownsQuestion(supabase: Client, userId: string, questionId: string) {
    const { data: question, error } = await supabase
        .from('questions')
        .select('id, test_id, question_type, tests!inner(author_id)')
        .eq('id', questionId)
        .eq('tests.author_id', userId)
        .maybeSingle()

    if (error || question === null) {
        console.error("ownsQuestion failed: question not found or user is not the author", error)
        return null
    }

    return question
}

async function lastOrder(supabase: Client, table: 'questions' | 'options', column: 'test_id' | 'question_id', id: string) {
    const { data, error } = await supabase
        .from(table)
        .select('sort_order')
        .eq(column, id)
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle()

    if (error) {
        console.error("lastOrder failed:", error)
        return null
    }

    return data?.sort_order ?? 0
}

function revalidateQuestion(testId: string, questionId: string) {
    revalidatePath(`/manage-tests/${testId}`)
    revalidatePath(`/manage-tests/${testId}/questions/${questionId}/edit`)
}

// Creates a question together with its options and the answer key.
export async function createQuestion(prevState: QuestionFormState, formData: FormData): Promise<QuestionFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const test_id = readText(formData, "test_id")
    const question = readText(formData, "question")
    const question_type = readText(formData, "question_type")
    const short_answer = readText(formData, "short_answer")
    const correct = new Set(formData.getAll("correct").map(String))
    const options = formData.getAll("option")
        .map((value, index) => ({ option: String(value).trim(), isCorrect: correct.has(String(index)) }))
        .filter(({ option }) => option !== "")

    if (!test_id) {
        return { message: "Не удалось определить тест. Обновите страницу" }
    }

    if (!question) {
        return { message: "Напишите текст вопроса" }
    }

    if (!QUESTION_TYPES.includes(question_type)) {
        return { message: "Неправильный тип вопроса" }
    }

    if (question_type === "short_answer") {
        if (!short_answer) return { message: "Напишите правильный ответ" }
    } else {
        const count = options.filter(({ isCorrect }) => isCorrect).length

        if (options.length < 2) return { message: "Напишите хотя бы два варианта ответа" }
        if (count === 0) return { message: "Отметьте правильный вариант" }
        if (question_type === "single" && count > 1) return { message: "Правильный вариант должен быть один" }
    }

    const [isOwner, last] = await Promise.all([
        ownsTest(supabase, user.id, test_id),
        lastOrder(supabase, 'questions', 'test_id', test_id),
    ])

    if (!isOwner || last === null) {
        return { message: "Не удалось создать вопрос" }
    }

    const { data: created, error: errorQuestion } = await supabase
        .from('questions')
        .insert({ test_id, question, question_type, sort_order: last + 1 })
        .select('id')
        .single()

    if (errorQuestion) {
        console.error("createQuestion failed:", errorQuestion)
        return { message: "Не удалось создать вопрос" }
    }

    const errorAnswers = await insertAnswers(supabase, created.id, question_type === "short_answer" ? short_answer : options)

    if (errorAnswers) {
        console.error("createQuestion failed:", errorAnswers)
        // Half a question would count as a wrong answer for everybody.
        await supabase.from('questions').delete().eq('id', created.id)
        return { message: "Не удалось создать вопрос" }
    }

    revalidatePath(`/manage-tests/${test_id}`)
    return { message: "", success: true }
}

async function insertAnswers(supabase: Client, question_id: string, answers: string | { option: string, isCorrect: boolean }[]) {
    if (typeof answers === "string") {
        return (await supabase.from('correct_answers').insert({ question_id, short_answer: answers })).error
    }

    const rows = answers.map(({ option }, index) => ({ question_id, option, sort_order: index + 1 }))
    const { data: created, error } = await supabase.from('options').insert(rows).select('id, sort_order')

    if (error) return error

    return (await supabase.from('correct_answers').insert(
        created
            .filter(({ sort_order }) => answers[sort_order - 1].isCorrect)
            .map(({ id }) => ({ question_id, option_id: id }))
    )).error
}

export async function updateQuestion(prevState: QuestionFormState, formData: FormData): Promise<QuestionFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const id = readText(formData, "id")
    const test_id = readText(formData, "test_id")
    const question = readText(formData, "question")
    const question_type = readText(formData, "question_type")

    const values = { question, question_type }

    if (!id || !test_id) {
        return { message: "Не удалось определить вопрос. Обновите страницу", values }
    }

    if (!question) {
        return { message: "Напишите текст вопроса", values }
    }

    if (!QUESTION_TYPES.includes(question_type)) {
        return { message: "Неправильный тип вопроса", values }
    }

    if (!await ownsTest(supabase, user.id, test_id)) {
        return { message: "Не удалось обновить вопрос", values }
    }

    const { data: updated, error } = await supabase
        .from('questions')
        .update({ question, question_type })
        .eq('id', id)
        .eq('test_id', test_id)
        .select('id')

    if (error || updated.length === 0) {
        console.error("updateQuestion failed:", error ?? "question not found")
        return { message: "Не удалось обновить вопрос", values }
    }

    revalidateQuestion(test_id, id)
    return { message: "", success: true, values }
}

export async function deleteQuestion(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const id = readText(formData, "id")
    const test_id = readText(formData, "test_id")

    if (!id || !test_id) {
        console.error("deleteQuestion failed: id and test_id can not be null")
        return
    }

    if (!await ownsTest(supabase, user.id, test_id)) {
        return
    }

    const { data: deleted, error } = await supabase
        .from('questions')
        .delete()
        .eq('id', id)
        .eq('test_id', test_id)
        .select('id')

    if (error || deleted.length === 0) {
        console.error("deleteQuestion failed:", error ?? "question not found")
        return
    }

    revalidatePath(`/manage-tests/${test_id}`)
}

export async function createOption(prevState: OptionFormState, formData: FormData): Promise<OptionFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const question_id = readText(formData, "question_id")
    const option = readText(formData, "option")

    const values = { option }

    if (!question_id) {
        return { message: "Не удалось определить вопрос. Обновите страницу", values }
    }

    if (!option) {
        return { message: "Напишите вариант ответа", values }
    }

    const [question, last] = await Promise.all([
        ownsQuestion(supabase, user.id, question_id),
        lastOrder(supabase, 'options', 'question_id', question_id),
    ])

    if (question === null || last === null) {
        return { message: "Не удалось создать вариант ответа", values }
    }

    const { error } = await supabase
        .from('options')
        .insert({ question_id, option, sort_order: last + 1 })

    if (error) {
        console.error("createOption failed:", error)
        return { message: "Не удалось создать вариант ответа", values }
    }

    revalidateQuestion(question.test_id, question_id)
    return { message: "", success: true }
}

export async function updateOption(prevState: OptionFormState, formData: FormData): Promise<OptionFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const id = readText(formData, "id")
    const question_id = readText(formData, "question_id")
    const option = readText(formData, "option")

    const values = { option }

    if (!id || !question_id) {
        return { message: "Не удалось определить вариант. Обновите страницу", values }
    }

    if (!option) {
        return { message: "Напишите вариант ответа", values }
    }

    const question = await ownsQuestion(supabase, user.id, question_id)

    if (question === null) {
        return { message: "Не удалось обновить вариант ответа", values }
    }

    const { data: updated, error } = await supabase
        .from('options')
        .update({ option })
        .eq('id', id)
        .eq('question_id', question_id)
        .select('id')

    if (error || updated.length === 0) {
        console.error("updateOption failed:", error ?? "option not found")
        return { message: "Не удалось обновить вариант ответа", values }
    }

    revalidateQuestion(question.test_id, question_id)
    return { message: "", success: true, values }
}

export async function deleteOption(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const id = readText(formData, "id")
    const question_id = readText(formData, "question_id")

    if (!id || !question_id) {
        console.error("deleteOption failed: id and question_id can not be null")
        return
    }

    const question = await ownsQuestion(supabase, user.id, question_id)

    if (question === null) {
        return
    }

    // The database removes the option from the answer key by itself.
    const { data: deleted, error } = await supabase
        .from('options')
        .delete()
        .eq('id', id)
        .eq('question_id', question_id)
        .select('id')

    if (error || deleted.length === 0) {
        console.error("deleteOption failed:", error ?? "option not found")
        return
    }

    revalidateQuestion(question.test_id, question_id)
}

export async function toggleCorrectOption(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const question_id = readText(formData, "question_id")
    const option_id = readText(formData, "option_id")

    if (!question_id || !option_id) {
        console.error("toggleCorrectOption failed: question_id and option_id can not be null")
        return
    }

    const [question, { data: existing, error: errorExisting }] = await Promise.all([
        ownsQuestion(supabase, user.id, question_id),
        supabase
            .from('correct_answers')
            .select('id')
            .eq('question_id', question_id)
            .eq('option_id', option_id)
            .maybeSingle(),
    ])

    if (question === null) {
        return
    }

    if (errorExisting) {
        console.error("toggleCorrectOption failed:", errorExisting)
        return
    }

    if (question.question_type === 'short_answer') {
        console.error("toggleCorrectOption failed: short answer question has no options")
        return
    }

    if (existing !== null || question.question_type === 'single') {
        const clear = supabase.from('correct_answers').delete().eq('question_id', question_id)
        const { error } = await (existing !== null ? clear.eq('id', existing.id) : clear)

        if (error) {
            console.error("toggleCorrectOption failed:", error)
            return
        }
    }

    if (existing === null) {
        const { error } = await supabase
            .from('correct_answers')
            .insert({ question_id, option_id })

        if (error) {
            console.error("toggleCorrectOption failed:", error)
            return
        }
    }

    revalidateQuestion(question.test_id, question_id)
}

export async function setShortAnswer(prevState: ShortAnswerFormState, formData: FormData): Promise<ShortAnswerFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const question_id = readText(formData, "question_id")
    const short_answer = readText(formData, "short_answer")

    const values = { short_answer }

    if (!question_id) {
        return { message: "Не удалось определить вопрос. Обновите страницу", values }
    }

    if (!short_answer) {
        return { message: "Напишите правильный ответ", values }
    }

    const question = await ownsQuestion(supabase, user.id, question_id)

    if (question === null) {
        return { message: "Не удалось сохранить правильный ответ", values }
    }

    if (question.question_type !== 'short_answer') {
        console.error("setShortAnswer failed: question is not a short answer question")
        return { message: "Не удалось сохранить правильный ответ", values }
    }

    const { error: errorClear } = await supabase
        .from('correct_answers')
        .delete()
        .eq('question_id', question_id)

    if (errorClear) {
        console.error("setShortAnswer failed:", errorClear)
        return { message: "Не удалось сохранить правильный ответ", values }
    }

    const { error: errorInsert } = await supabase
        .from('correct_answers')
        .insert({ question_id, short_answer })

    if (errorInsert) {
        console.error("setShortAnswer failed:", errorInsert)
        return { message: "Не удалось сохранить правильный ответ", values }
    }

    revalidateQuestion(question.test_id, question_id)
    return { message: "", success: true, values }
}

// Swaps sort_order with the neighbour in the given direction. There is no
// unique constraint on sort_order, so the two updates may run side by side.
async function swapWithNeighbour(supabase: Client, table: 'questions' | 'options', column: 'test_id' | 'question_id', parentId: string, id: string, direction: string) {
    const { data: rows, error } = await supabase
        .from(table)
        .select('id, sort_order')
        .eq(column, parentId)
        .order('sort_order')

    if (error) {
        console.error("swapWithNeighbour failed:", error)
        return false
    }

    const index = rows.findIndex(row => row.id === id)
    const current = rows[index]
    const neighbour = rows[direction === 'up' ? index - 1 : index + 1]

    if (!current || !neighbour) {
        return false
    }

    const results = await Promise.all([
        supabase.from(table).update({ sort_order: neighbour.sort_order }).eq('id', current.id),
        supabase.from(table).update({ sort_order: current.sort_order }).eq('id', neighbour.id),
    ])

    for (const { error } of results) {
        if (error) console.error("swapWithNeighbour failed:", error)
    }

    return true
}

export async function moveQuestion(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const id = readText(formData, "id")
    const test_id = readText(formData, "test_id")
    const direction = readText(formData, "direction")

    if (!id || !test_id || (direction !== 'up' && direction !== 'down')) {
        console.error("moveQuestion failed: id, test_id and direction are required")
        return
    }

    if (await ownsTest(supabase, user.id, test_id) && await swapWithNeighbour(supabase, 'questions', 'test_id', test_id, id, direction)) {
        revalidatePath(`/manage-tests/${test_id}`)
    }
}

export async function moveOption(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const id = readText(formData, "id")
    const question_id = readText(formData, "question_id")
    const direction = readText(formData, "direction")

    if (!id || !question_id || (direction !== 'up' && direction !== 'down')) {
        console.error("moveOption failed: id, question_id and direction are required")
        return
    }

    const question = await ownsQuestion(supabase, user.id, question_id)

    if (question !== null && await swapWithNeighbour(supabase, 'options', 'question_id', question_id, id, direction)) {
        revalidateQuestion(question.test_id, question_id)
    }
}

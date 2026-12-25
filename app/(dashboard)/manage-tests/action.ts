"use server"

import { TestFormState } from "@/lib/types";
import { requireUser } from "@/lib/auth";
import createServerClient from "@/lib/supabase/server"
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

function readValues(formData: FormData) {
    return {
        title: String(formData.get("title") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
    }
}

export async function createTest(prevState: TestFormState, formData: FormData): Promise<TestFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])
    const values = readValues(formData)

    if (!values.title) {
        return { message: "Напишите название теста", values }
    }

    // A new test has no questions yet, so it starts as a draft.
    const { data: test, error } = await supabase
        .from('tests')
        .insert({ title: values.title, description: values.description || null, published: false, author_id: user.id })
        .select('id')
        .single()

    if (error) {
        console.error("createTest failed:", error)
        return { message: "Не удалось создать тест", values }
    }

    revalidatePath('/manage-tests')
    return redirect(`/manage-tests/${test.id}`)
}

export async function updateTest(prevState: TestFormState, formData: FormData): Promise<TestFormState> {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])
    const id = String(formData.get("id") ?? "")
    const values = readValues(formData)

    if (!values.title) {
        return { message: "Напишите название теста", values }
    }

    const { data: updated, error } = await supabase
        .from('tests')
        .update({ title: values.title, description: values.description || null })
        .eq('id', id)
        .eq('author_id', user.id)
        .select('id')

    if (error || updated.length === 0) {
        console.error("updateTest failed:", error ?? "test not found or user is not the author")
        return { message: "Не удалось сохранить тест", values }
    }

    revalidatePath('/manage-tests')
    revalidatePath(`/manage-tests/${id}`)
    return redirect(`/manage-tests/${id}`)
}

export async function setTestPublished(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])
    const id = String(formData.get("id") ?? "")

    const { data: updated, error } = await supabase
        .from('tests')
        .update({ published: formData.get("published") === "true" })
        .eq('id', id)
        .eq('author_id', user.id)
        .select('id')

    if (error || updated.length === 0) {
        console.error("setTestPublished failed:", error ?? "test not found or user is not the author")
        return
    }

    revalidatePath('/manage-tests')
    revalidatePath(`/manage-tests/${id}`)
    revalidatePath('/tests')
}

export async function deleteTest(formData: FormData) {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])
    const id = String(formData.get("id") ?? "")

    const { data: deleted, error } = await supabase
        .from('tests')
        .delete()
        .eq('id', id)
        .eq('author_id', user.id)
        .select('id')

    if (error || deleted.length === 0) {
        console.error("deleteTest failed:", error ?? "test not found or user is not the author")
        return
    }

    revalidatePath('/manage-tests')
    return redirect('/manage-tests')
}

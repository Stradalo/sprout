"use server"

import { firstVideoId, parseLessonBlocks } from "@/lib/lesson-blocks"
import createServerClient from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { LessonFormState } from "@/lib/types"

// Creates a lesson, or updates the one whose id is in the form.
export async function saveLesson(prevState: LessonFormState, formData: FormData): Promise<LessonFormState> {
    const supabase = await createServerClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return redirect('/')
    }

    const text = (name: string) => String(formData.get(name) ?? "").trim()

    const id = text("id")
    const title = text("title")
    const description = text("description")
    const content = String(formData.get("content") ?? "")

    if (!title) {
        return { message: "Название урока не может быть пустым" }
    }

    if (!description) {
        return { message: "Описание не может быть пустым" }
    }

    const values = {
        title,
        description,
        content,
        module_id: text("module_id") || null,
        published: formData.get("published") === "true",
        // The content already places every video. The column keeps the first one
        // for anything that still reads it.
        youtube_id: firstVideoId(parseLessonBlocks(content)),
    }

    if (id) {
        const { data, error } = await supabase
            .from('lessons')
            .update(values)
            .eq('id', id)
            .eq('author_id', user.id)
            .select('id')

        if (error || data.length === 0) {
            console.error("lesson update failed:", error)
            return { message: "Не удалось обновить урок" }
        }

        revalidatePath(`/lessons/${id}`)
    } else {
        const { error } = await supabase
            .from('lessons')
            .insert({ ...values, author_id: user.id })

        if (error) {
            console.error("lesson insert failed:", error)
            return { message: "Не удалось создать урок" }
        }
    }

    revalidatePath('/manage-lessons')
    revalidatePath('/lessons')
    return redirect('/manage-lessons')
}

export async function deleteLesson(formData: FormData) {
    const supabase = await createServerClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return redirect('/')
    }

    const id = formData.get('id')

    const { error: errorLesson } = await supabase
        .from('lessons')
        .delete()
        .eq('id', id)
        .eq('author_id', user.id)

    if (errorLesson) {
        return
    }

    revalidatePath('/manage-lessons')
    revalidatePath('/lessons')
    return redirect('/manage-lessons')
}

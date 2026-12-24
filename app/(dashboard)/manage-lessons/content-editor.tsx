"use client"

import { useEffect, useRef, useState } from "react";
import createFrontClient from "@/lib/supabase/client";
import LessonContent from "@/app/(dashboard)/lessons/lesson-content";
import { LESSON_IMAGE_ACCEPT, LESSON_IMAGE_BUCKET, LESSON_IMAGE_TYPES, MAX_LESSON_IMAGE_SIZE } from "@/lib/lessons";

// One text block of a lesson being edited: markdown on one side, the text exactly
// as a student will see it on the other.
export default function ContentEditor({ content, onChange, onUploadingChange }: {
    content: string,
    onChange: (content: string) => void,
    onUploadingChange: (uploading: boolean) => void,
}) {
    const [uploading, setUploading] = useState(false)
    const [message, setMessage] = useState("")

    // An upload outlives the render that started it, and the writer keeps typing.
    const latestContent = useRef(content)
    useEffect(() => { latestContent.current = content }, [content])

    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)

    // Wraps the selection, or drops the placeholder in when nothing is selected,
    // then puts the caret back where the writer expects it.
    function wrap(before: string, after: string, placeholder: string) {
        const textarea = textareaRef.current

        if (textarea === null) {
            return
        }

        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const selected = content.slice(start, end) || placeholder

        insert(start, end, `${before}${selected}${after}`, before.length, before.length + selected.length)
    }

    // Markdown that only makes sense at the start of a line: heading, list item.
    function prefixLine(prefix: string) {
        const textarea = textareaRef.current

        if (textarea === null) {
            return
        }

        const start = textarea.selectionStart
        const lineStart = content.lastIndexOf("\n", start - 1) + 1

        insert(lineStart, lineStart, prefix, prefix.length, prefix.length)
    }

    function insert(from: number, to: number, text: string, selectFrom: number, selectTo: number) {
        const current = latestContent.current
        const next = current.slice(0, from) + text + current.slice(to)

        latestContent.current = next
        onChange(next)

        // The state update repaints the textarea, so the caret is restored after it.
        requestAnimationFrame(() => {
            const textarea = textareaRef.current

            if (textarea === null) {
                return
            }

            textarea.focus()
            textarea.setSelectionRange(from + selectFrom, from + selectTo)
        })
    }

    function finishUpload(error = "") {
        setUploading(false)
        onUploadingChange(false)
        setMessage(error)
    }

    async function uploadImage(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0]

        // The same input is reused for every upload, so it is cleared right away.
        event.target.value = ""

        if (!file) {
            return
        }

        if (!(file.type in LESSON_IMAGE_TYPES)) {
            return setMessage("Можно вставить только PNG, JPG, WEBP или GIF")
        }

        if (file.size > MAX_LESSON_IMAGE_SIZE) {
            return setMessage("Изображение больше 10 МБ")
        }

        setMessage("")
        setUploading(true)
        onUploadingChange(true)

        const supabase = createFrontClient()

        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return finishUpload("Войдите заново, чтобы загрузить изображение")
        }

        // Storage RLS lets only a teacher write here, and only into the folder
        // named after their own id.
        const path = `${user.id}/${crypto.randomUUID()}.${LESSON_IMAGE_TYPES[file.type]}`

        const { error: errorUpload } = await supabase.storage
            .from(LESSON_IMAGE_BUCKET)
            .upload(path, file, { contentType: file.type })

        if (errorUpload) {
            console.error("lesson image upload failed:", errorUpload)
            return finishUpload("Не удалось загрузить изображение")
        }

        const { data: { publicUrl } } = supabase.storage.from(LESSON_IMAGE_BUCKET).getPublicUrl(path)

        const textarea = textareaRef.current
        const at = textarea?.selectionStart ?? latestContent.current.length

        insert(at, at, `\n![${file.name}](${publicUrl})\n`, 0, 0)
        finishUpload()
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1">
                <button type="button" className="btn-ghost px-3 font-bold" onClick={() => wrap("**", "**", "текст")} title="Жирный" aria-label="Жирный">Ж</button>
                <button type="button" className="btn-ghost px-3" onClick={() => prefixLine("## ")}>Заголовок</button>
                <button type="button" className="btn-ghost px-3" onClick={() => prefixLine("- ")}>Список</button>
                <button type="button" className="btn-ghost px-3" onClick={() => prefixLine("> ")}>Выделение</button>
                <button type="button" className="btn-ghost px-3" onClick={() => wrap("$", "$", "x^2")}>Формула</button>
                <button type="button" className="btn-ghost px-3" onClick={() => wrap("\n$$\n", "\n$$\n", "x^2 + y^2 = z^2")}>Формула блоком</button>
                <button type="button" className="btn-ghost px-3" onClick={() => fileRef.current?.click()} disabled={uploading}>
                    { uploading && <span className="spinner" /> }
                    { uploading ? "Загружаем…" : "Изображение" }
                </button>
            </div>

            <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept={LESSON_IMAGE_ACCEPT}
                onChange={uploadImage}
            />

            <div className="grid gap-4 lg:grid-cols-2">
                <textarea
                    ref={textareaRef}
                    aria-label="Текст блока"
                    className="input field-sizing-content min-h-56 font-mono leading-relaxed"
                    placeholder={"## О чём урок\n\nПишите здесь. Формулы: $x^2$"}
                    value={content}
                    onChange={event => onChange(event.target.value)}
                    autoFocus
                />
                <div className="min-w-0 rounded-card border border-dashed border-border px-4 py-1">
                    { content.trim() === ""
                        ? <p className="py-2 text-sm text-muted">Здесь сразу видно, как текст выглядит в уроке.</p>
                        : <LessonContent content={content} /> }
                </div>
            </div>

            { message !== "" && (
                <p className="form-error" role="alert">{ message }</p>
            )}
        </div>
    )
}

"use client"

import { useRef, useState } from "react";
import createFrontClient from "@/lib/supabase/client";
import LessonContent from "@/app/(dashboard)/lessons/lesson-content";
import { LESSON_IMAGE_ACCEPT, LESSON_IMAGE_BUCKET, LESSON_IMAGE_TYPES, MAX_LESSON_IMAGE_SIZE } from "@/lib/lessons";

// Markdown editor for lesson content. Underneath it is still a plain
// <textarea name="content">, so the server actions that create and update a
// lesson need no changes.
export default function ContentEditor({ defaultValue = "" }: { defaultValue?: string }) {
    const [content, setContent] = useState(defaultValue)
    const [preview, setPreview] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [message, setMessage] = useState("")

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
        const next = content.slice(0, from) + text + content.slice(to)

        setContent(next)
        setPreview(false)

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

        const supabase = createFrontClient()

        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            setUploading(false)
            return setMessage("Войдите заново, чтобы загрузить изображение")
        }

        // Storage RLS lets only a teacher write here, and only into the folder
        // named after their own id.
        const path = `${user.id}/${crypto.randomUUID()}.${LESSON_IMAGE_TYPES[file.type]}`

        const { error: errorUpload } = await supabase.storage
            .from(LESSON_IMAGE_BUCKET)
            .upload(path, file, { contentType: file.type })

        if (errorUpload) {
            console.error("lesson image upload failed:", errorUpload)
            setUploading(false)
            return setMessage("Не удалось загрузить изображение")
        }

        const { data: { publicUrl } } = supabase.storage.from(LESSON_IMAGE_BUCKET).getPublicUrl(path)

        const textarea = textareaRef.current
        const at = textarea?.selectionStart ?? content.length

        insert(at, at, `\n![${file.name}](${publicUrl})\n`, 0, 0)
        setUploading(false)
    }

    return (
        <div className="field">
            <label className="label" htmlFor="content">Содержание</label>

            <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn-ghost" onClick={() => wrap("**", "**", "текст")} title="Жирный">Ж</button>
                <button type="button" className="btn-ghost" onClick={() => prefixLine("## ")} title="Заголовок">Заголовок</button>
                <button type="button" className="btn-ghost" onClick={() => prefixLine("- ")} title="Список">Список</button>
                <button type="button" className="btn-ghost" onClick={() => wrap("$", "$", "x^2")} title="Формула в строке">Формула</button>
                <button type="button" className="btn-ghost" onClick={() => wrap("\n$$\n", "\n$$\n", "x^2 + y^2 = z^2")} title="Формула блоком">Формула блоком</button>
                <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()} disabled={uploading}>
                    { uploading && <span className="spinner" /> }
                    { uploading ? "Загружаем…" : "Изображение" }
                </button>

                <span className="ml-auto flex items-center gap-2">
                    <button
                        type="button"
                        className={preview ? "btn-ghost" : "btn-primary"}
                        onClick={() => setPreview(false)}
                    >
                        Текст
                    </button>
                    <button
                        type="button"
                        className={preview ? "btn-primary" : "btn-ghost"}
                        onClick={() => setPreview(true)}
                    >
                        Просмотр
                    </button>
                </span>
            </div>

            <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept={LESSON_IMAGE_ACCEPT}
                onChange={uploadImage}
            />

            {/* The textarea stays mounted while previewing so the caret, the undo
                history and the posted form value all survive the toggle. */}
            <textarea
                ref={textareaRef}
                id="content"
                name="content"
                className={preview ? "hidden" : "input min-h-72 font-mono"}
                placeholder="Напишите урок. Markdown и формулы LaTeX: $x^2$ в строке"
                value={content}
                onChange={event => setContent(event.target.value)}
                rows={14}
            />

            { preview && (
                <div className="card min-h-72">
                    { content.trim() === ""
                        ? <p className="text-muted">Пока пусто</p>
                        : <LessonContent content={content} /> }
                </div>
            )}

            { message !== "" && (
                <p className="form-error">{ message }</p>
            )}

            <p className="text-sm text-muted">
                Markdown: ## заголовок, - список, **жирный**. Формулы LaTeX: $x^2$ в строке.
                Чтобы формула встала по центру отдельным блоком, $$ должны стоять на своих строках —
                это делает кнопка «Формула блоком».
            </p>
        </div>
    )
}

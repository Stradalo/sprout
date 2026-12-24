"use client"

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { atlasSections } from "@/lib/atlas-topics";
import { lessonKinds, parseLessonBlocks, serializeLessonBlocks, type LessonBlock } from "@/lib/lesson-blocks";
import { formulaAtlas, materialGroups, mathMaterials } from "@/lib/math-resources";
import type { Lesson, Module } from "@/lib/types";
import { extractYoutubeId } from "@/lib/utils";
import { LessonBlockView, LessonVideo } from "@/app/(dashboard)/lessons/lesson-blocks";
import LessonContent from "@/app/(dashboard)/lessons/lesson-content";
import LessonView from "@/app/(dashboard)/lessons/lesson-view";
import MaterialBlock from "@/app/(dashboard)/lessons/material-block";
import { saveLesson } from "./action";
import ContentEditor from "./content-editor";

// A block while it is being edited: it may still be empty or hold a bad link.
type Draft = { id: string } & (
    | { type: "text", text: string }
    | { type: "video", url: string }
    | { type: "material", slug: string, topic: string }
)

const BLOCK_NAMES: Record<Draft["type"], string> = {
    text: "Текст",
    video: "Видео",
    material: "Интерактив",
}

function toDraft(block: LessonBlock, id: string): Draft {
    if (block.type === "video") return { id, type: "video", url: `https://www.youtube.com/watch?v=${block.youtubeId}` };
    if (block.type === "material") return { id, type: "material", slug: block.slug, topic: block.topic ?? "" };
    return { id, ...block };
}

function emptyDraft(type: Draft["type"]): Draft {
    const id = crypto.randomUUID();
    if (type === "video") return { id, type, url: "" };
    if (type === "material") return { id, type, slug: "", topic: "" };
    return { id, type, text: "" };
}

// Blocks nobody filled in are simply left out of the lesson.
function toBlocks(drafts: Draft[]): LessonBlock[] {
    return drafts.flatMap((draft): LessonBlock[] => {
        if (draft.type === "text") return draft.text.trim() ? [{ type: "text", text: draft.text }] : [];
        if (draft.type === "material") {
            return draft.slug ? [{ type: "material", slug: draft.slug, topic: draft.topic || undefined }] : [];
        }
        const youtubeId = extractYoutubeId(draft.url);
        return youtubeId ? [{ type: "video", youtubeId }] : [];
    });
}

function hasBadVideo(drafts: Draft[]) {
    return drafts.some(draft => draft.type === "video" && draft.url.trim() !== "" && extractYoutubeId(draft.url) === null);
}

function AddBlock({ onAdd }: { onAdd: (type: Draft["type"]) => void }) {
    return (
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Добавить блок">
            <span className="h-px flex-1 bg-border" />
            {(Object.keys(BLOCK_NAMES) as Draft["type"][]).map(type => (
                <button type="button" className="btn-ghost px-3 py-1" key={type} onClick={() => onAdd(type)}>
                    <span aria-hidden="true">+</span> {BLOCK_NAMES[type]}
                </button>
            ))}
            <span className="h-px flex-1 bg-border" />
        </div>
    );
}

function VideoFields({ url, title, onChange }: { url: string, title: string, onChange: (url: string) => void }) {
    const youtubeId = extractYoutubeId(url);

    return (
        <div className="space-y-3">
            <input
                type="url"
                className="input"
                aria-label="Ссылка на YouTube"
                placeholder="Вставьте ссылку на YouTube"
                value={url}
                onChange={event => onChange(event.target.value)}
            />
            {url.trim() !== "" && youtubeId === null && (
                <p className="form-error">Это не похоже на ссылку на видео YouTube.</p>
            )}
            {youtubeId && <LessonVideo youtubeId={youtubeId} title={title} />}
        </div>
    );
}

function MaterialFields({ slug, topic, onChange }: { slug: string, topic: string, onChange: (value: { slug: string, topic: string }) => void }) {
    return (
        <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
                <select
                    className="select"
                    aria-label="Интерактивный материал"
                    value={slug}
                    onChange={event => onChange({ slug: event.target.value, topic: "" })}
                >
                    <option value="">Выберите материал</option>
                    <option value={formulaAtlas.slug}>{formulaAtlas.title}</option>
                    {materialGroups.map(group => (
                        <optgroup label={group.title} key={group.id}>
                            {mathMaterials.filter(material => material.group === group.id).map(material => (
                                <option value={material.slug} key={material.slug}>{material.title}</option>
                            ))}
                        </optgroup>
                    ))}
                </select>
                {slug === formulaAtlas.slug && (
                    <select
                        className="select"
                        aria-label="Тема атласа"
                        value={topic}
                        onChange={event => onChange({ slug, topic: event.target.value })}
                    >
                        <option value="">Весь атлас</option>
                        {atlasSections.map(section => (
                            <optgroup label={section.title} key={section.id}>
                                {section.topics.map(item => (
                                    <option value={`${section.id}/${item.id}`} key={item.id}>{item.title}</option>
                                ))}
                            </optgroup>
                        ))}
                    </select>
                )}
            </div>
            {slug && <MaterialBlock key={`${slug}/${topic}`} slug={slug} topic={topic || undefined} />}
        </div>
    );
}

export default function LessonEditor({ lesson, modules }: { lesson?: Lesson, modules: Pick<Module, "id" | "title">[] }) {
    const [state, save, saving] = useActionState(saveLesson, { message: "" });
    const [title, setTitle] = useState(lesson?.title ?? "");
    const [description, setDescription] = useState(lesson?.description ?? "");
    const [moduleId, setModuleId] = useState(lesson?.module_id ?? "");
    const [drafts, setDrafts] = useState<Draft[]>(() => {
        const blocks = parseLessonBlocks(lesson?.content ?? null, lesson?.youtube_id);
        return blocks.length ? blocks.map((block, index) => toDraft(block, `saved-${index}`)) : [{ id: "first", type: "text", text: "" }];
    });
    // The text block with its markdown open. The others look like the lesson.
    const [writing, setWriting] = useState<string | null>(lesson ? null : "first");
    const [preview, setPreview] = useState(false);
    const [uploads, setUploads] = useState(0);
    const [changed, setChanged] = useState(false);
    const [problem, setProblem] = useState("");

    const published = lesson?.published ?? false;
    const busy = saving || uploads > 0;

    useEffect(() => {
        if (!changed || saving) return;

        function warn(event: BeforeUnloadEvent) {
            event.preventDefault();
        }

        // Links inside the app never unload the page, so they are asked about here,
        // before the router sees the click.
        function confirmLink(event: MouseEvent) {
            const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
            if (!link || link.getAttribute("target") === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
            // In a text block a click on a link only opens the block.
            if (link.closest("[data-text-block]")) return;
            if (!window.confirm("Уйти со страницы? Несохранённые изменения пропадут.")) {
                event.preventDefault();
                event.stopPropagation();
            }
        }

        window.addEventListener("beforeunload", warn);
        window.addEventListener("click", confirmLink, true);
        return () => {
            window.removeEventListener("beforeunload", warn);
            window.removeEventListener("click", confirmLink, true);
        };
    }, [changed, saving]);

    function markChanged() {
        setChanged(true);
        setProblem("");
    }

    function edit(update: (drafts: Draft[]) => Draft[]) {
        setDrafts(update);
        markChanged();
    }

    // Closing a block mid-upload would leave the image nowhere to go.
    function write(id: string | null) {
        if (uploads === 0) setWriting(id);
    }

    function change(id: string, values: object) {
        edit(current => current.map(draft => draft.id === id ? { ...draft, ...values } as Draft : draft));
    }

    function add(type: Draft["type"], index: number) {
        const draft = emptyDraft(type);
        edit(current => current.toSpliced(index, 0, draft));
        if (type === "text") write(draft.id);
    }

    function move(index: number, step: 1 | -1) {
        edit(current => {
            const next = [...current];
            [next[index], next[index + step]] = [next[index + step], next[index]];
            return next;
        });
    }

    function submit(publish: boolean) {
        if (!title.trim()) return setProblem("Напишите название урока.");
        if (!description.trim()) return setProblem("Напишите короткое описание: его видно в списке уроков.");
        if (hasBadVideo(drafts)) return setProblem("Проверьте ссылку на видео или удалите этот блок.");

        const content = serializeLessonBlocks(toBlocks(drafts));
        if (publish && !content) return setProblem("Добавьте в урок хотя бы один блок, прежде чем публиковать.");

        setProblem("");
        const form = new FormData();
        form.set("id", lesson?.id ?? "");
        form.set("title", title);
        form.set("description", description);
        form.set("module_id", moduleId);
        form.set("content", content);
        form.set("published", String(publish));
        startTransition(() => save(form));
    }

    // Read back through storage, so the preview shows what will really be saved.
    const saved = parseLessonBlocks(serializeLessonBlocks(toBlocks(drafts)));
    const message = problem || state.message;

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="card z-10 space-y-2 py-3 sm:sticky sm:top-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Link className="btn-ghost px-2" href="/manage-lessons">← К урокам</Link>
                    <span className={published ? "badge-success" : "badge-muted"}>{published ? "Опубликован" : "Черновик"}</span>
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                        <button type="button" className="btn-ghost" aria-pressed={preview} onClick={() => setPreview(!preview)}>
                            {preview ? "Вернуться к правке" : "Как увидит ученик"}
                        </button>
                        <button type="button" className="btn-ghost border border-border" disabled={busy} onClick={() => submit(false)}>
                            {published ? "Снять с публикации" : "Сохранить черновик"}
                        </button>
                        <button type="button" className="btn-primary" disabled={busy} onClick={() => submit(true)}>
                            {busy && <span className="spinner" />}
                            {saving ? "Сохраняем…" : uploads > 0 ? "Загружаем…" : published ? "Сохранить" : "Опубликовать"}
                        </button>
                    </div>
                </div>
                {message && <p className="form-error" role="alert">{message}</p>}
            </div>

            {preview && (
                <LessonView
                    title={title || "Урок без названия"}
                    description={description}
                    section={modules.find(({ id }) => id === moduleId)?.title}
                    kinds={lessonKinds(saved)}
                    back={null}
                >
                    {saved.length === 0 && <p className="empty-state text-muted">В уроке пока нет блоков.</p>}
                    {saved.map((block, index) => <LessonBlockView block={block} title={title} key={index} />)}
                </LessonView>
            )}

            {/* Hidden rather than unmounted: an upload may still be running. */}
            <div className={preview ? "hidden" : "mx-auto max-w-4xl space-y-6"}>
                <header className="space-y-2">
                    <select
                        className="select w-auto max-w-full"
                        aria-label="Модуль"
                        value={moduleId}
                        onChange={event => { setModuleId(event.target.value); markChanged(); }}
                    >
                        <option value="">Без модуля</option>
                        {modules.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}
                    </select>
                    <input
                        className="editable page-title text-3xl"
                        aria-label="Название урока"
                        placeholder="Название урока"
                        value={title}
                        onChange={event => { setTitle(event.target.value); markChanged(); }}
                    />
                    <textarea
                        className="editable field-sizing-content resize-none leading-relaxed text-muted"
                        aria-label="Описание урока"
                        placeholder="Коротко: чему научится ученик"
                        rows={1}
                        value={description}
                        // Shown as a single paragraph in the list of lessons.
                        onChange={event => { setDescription(event.target.value.replace(/\s*\n\s*/g, " ")); markChanged(); }}
                    />
                </header>

                {drafts.map((draft, index) => (
                    <div className="space-y-6" key={draft.id}>
                        <section className="space-y-2" aria-label={`Блок ${index + 1}: ${BLOCK_NAMES[draft.type]}`}>
                            <div className="flex items-center gap-1">
                                <span className="mr-auto text-xs font-medium text-muted">{BLOCK_NAMES[draft.type]}</span>
                                {draft.type === "text" && (
                                    <button
                                        type="button"
                                        className="btn-ghost px-3 py-1"
                                        disabled={uploads > 0}
                                        onClick={() => write(writing === draft.id ? null : draft.id)}
                                    >
                                        {writing === draft.id ? "Готово" : "Изменить"}
                                    </button>
                                )}
                                <button type="button" className="btn-ghost px-3 py-1" aria-label="Поднять блок" title="Выше" disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                                <button type="button" className="btn-ghost px-3 py-1" aria-label="Опустить блок" title="Ниже" disabled={index === drafts.length - 1} onClick={() => move(index, 1)}>↓</button>
                                <button
                                    type="button"
                                    className="btn-ghost px-3 py-1 hover:text-danger-600"
                                    aria-label="Удалить блок"
                                    onClick={() => edit(current => current.filter(({ id }) => id !== draft.id))}
                                >
                                    Удалить
                                </button>
                            </div>

                            {draft.type === "video" && (
                                <VideoFields url={draft.url} title={title} onChange={url => change(draft.id, { url })} />
                            )}
                            {draft.type === "material" && (
                                <MaterialFields slug={draft.slug} topic={draft.topic} onChange={value => change(draft.id, value)} />
                            )}
                            {draft.type === "text" && (writing === draft.id ? (
                                <div className="card">
                                    <ContentEditor
                                        content={draft.text}
                                        onChange={text => change(draft.id, { text })}
                                        onUploadingChange={uploading => setUploads(count => count + (uploading ? 1 : -1))}
                                    />
                                </div>
                            ) : (
                                <div
                                    data-text-block
                                    className="card cursor-text sm:px-8 sm:py-5 hover:border-brand-500"
                                    onClick={event => {
                                        // A link in the text opens the editor too, not the page it leads to.
                                        event.preventDefault();
                                        write(draft.id);
                                    }}
                                >
                                    {draft.text.trim()
                                        ? <LessonContent content={draft.text} />
                                        : <p className="text-sm text-muted">Пустой блок. Нажмите, чтобы написать текст.</p>}
                                </div>
                            ))}
                        </section>
                        <AddBlock onAdd={type => add(type, index + 1)} />
                    </div>
                ))}

                {drafts.length === 0 && (
                    <div className="empty-state gap-4">
                        <p className="empty-state-subtitle">С чего начнётся урок?</p>
                        <AddBlock onAdd={type => add(type, 0)} />
                    </div>
                )}
            </div>
        </div>
    );
}

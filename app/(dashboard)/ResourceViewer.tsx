"use client";

import { useRef, useState } from "react";
import type { MathResource } from "@/lib/math-resources";

export default function ResourceViewer({ resource }: { resource: MathResource }) {
    const frameContainer = useRef<HTMLDivElement>(null);
    const [attempt, setAttempt] = useState(0);
    const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
    const [fullscreenError, setFullscreenError] = useState(false);

    function reload() {
        setStatus("loading");
        setAttempt(value => value + 1);
    }

    async function openFullscreen() {
        setFullscreenError(false);
        try {
            await frameContainer.current?.requestFullscreen();
        } catch {
            setFullscreenError(true);
        }
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                    Материал от{" "}
                    <a
                        className="rounded text-brand-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
                        href="https://github.com/mirrorsilence"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        mirrorsilence
                    </a>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <button className="btn-ghost" type="button" onClick={reload}>
                        Перезагрузить
                    </button>
                    <button className="btn-ghost" type="button" onClick={openFullscreen}>
                        На весь экран
                    </button>
                    <a className="btn-primary" href={resource.url} target="_blank" rel="noopener noreferrer">
                        Открыть отдельно ↗
                    </a>
                </div>
            </div>

            {fullscreenError && (
                <p className="text-sm text-muted" role="status">
                    Полноэкранный режим недоступен в этом браузере. Можно открыть материал отдельно.
                </p>
            )}

            <div
                ref={frameContainer}
                className="relative h-[75dvh] min-h-[36rem] overflow-hidden rounded-card border border-border bg-white [&:fullscreen]:h-dvh [&:fullscreen]:min-h-0 [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
            >
                {status === "loading" && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 bg-surface text-sm text-muted" role="status">
                        <span className="spinner" aria-hidden="true" />
                        Загрузка материала…
                    </div>
                )}
                <iframe
                    key={attempt}
                    className="h-full w-full border-0"
                    src={resource.url}
                    title={resource.title}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
                    referrerPolicy="no-referrer"
                    allowFullScreen
                    onLoad={() => setStatus("loaded")}
                    onError={() => setStatus("error")}
                />
            </div>

            <div className="space-y-1 text-sm text-muted">
                {status === "error" && (
                    <p className="text-danger-600" role="alert">Не удалось загрузить материал.</p>
                )}
                <p>Если материал не отображается, перезагрузите его или нажмите «Открыть отдельно».</p>
                <p>Результаты этих материалов не передаются в оценки Sprout. Если материал сохраняет прогресс, он остаётся в этом браузере.</p>
            </div>
        </div>
    );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { MathResource } from "@/lib/math-resources";

const progressKeys: Record<string, string> = {
    "calculus-10": "calculus-10-progress-v1",
    "trigonometry": "trigonometry-progress-v1",
    "perpendicular-iso": "perp-iso-v1",
    "kombinatorika": "komb-score",
};

export default function ResourceViewer({ resource }: { resource: MathResource }) {
    const frameContainer = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLIFrameElement>(null);
    const [attempt, setAttempt] = useState(0);
    const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
    const [fullscreenError, setFullscreenError] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        function syncFullscreen() {
            setFullscreen(document.fullscreenElement === frameContainer.current);
        }
        document.addEventListener("fullscreenchange", syncFullscreen);
        return () => document.removeEventListener("fullscreenchange", syncFullscreen);
    }, []);

    useEffect(() => {
        const progressKey = progressKeys[resource.slug];
        if (!progressKey) return;
        const storageKey = `sprout:math:${resource.slug}:${progressKey}`;

        function syncProgress(event: MessageEvent) {
            const contentWindow = frame.current?.contentWindow;
            if (!contentWindow || event.source !== contentWindow || event.origin !== "null") return;

            const { type, key, value } = event.data ?? {};
            if (type === "sprout-math:read-progress") {
                let saved: string | null = null;
                try {
                    saved = localStorage.getItem(storageKey);
                } catch {
                    // The resource can still run when the browser blocks storage.
                }
                // A sandboxed iframe has no origin we can target.
                contentWindow.postMessage({
                    type: "sprout-math:progress",
                    values: saved === null ? {} : { [progressKey]: saved },
                }, "*");
            } else if (
                type === "sprout-math:write-progress" &&
                key === progressKey &&
                typeof value === "string" && value.length <= 128_000
            ) {
                try {
                    localStorage.setItem(storageKey, value);
                } catch {}
            }
        }

        window.addEventListener("message", syncProgress);
        return () => window.removeEventListener("message", syncProgress);
    }, [resource.slug]);

    function reload() {
        setStatus("loading");
        setAttempt(value => value + 1);
    }

    async function toggleFullscreen() {
        setFullscreenError(false);
        try {
            if (fullscreen) {
                await document.exitFullscreen();
            } else {
                await frameContainer.current?.requestFullscreen();
            }
        } catch {
            setFullscreenError(true);
        }
    }

    return (
        <div className="space-y-2">
            <div
                ref={frameContainer}
                className="flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-[var(--shadow-card)] [&:fullscreen]:h-dvh [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
            >
                <div className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-1.5 sm:px-3">
                    <button className="btn-ghost px-2.5 sm:px-4" type="button" onClick={reload}>
                        Перезагрузить
                    </button>
                    <button className="btn-ghost px-2.5 sm:px-4" type="button" onClick={toggleFullscreen}>
                        {fullscreen ? "Свернуть экран" : "На весь экран"}
                    </button>
                    <a className="btn-ghost px-2.5 sm:ml-auto sm:px-4" href={resource.url} target="_blank" rel="noopener noreferrer">
                        Открыть отдельно <span aria-hidden="true">↗</span>
                    </a>
                </div>
                {fullscreenError && (
                    <p className="px-4 py-2 text-sm text-muted" role="status">
                        Полноэкранный режим недоступен в этом браузере.
                    </p>
                )}
                <div className={fullscreen ? "relative min-h-0 flex-1" : "relative h-[max(30rem,72dvh)]"}>
                    {status === "loading" && (
                        <div className="pointer-events-none absolute inset-0 grid place-content-center bg-surface text-sm text-muted" role="status">
                            <span className="flex items-center gap-3">
                                <span className="spinner" aria-hidden="true" /> Загрузка материала…
                            </span>
                        </div>
                    )}
                    {status === "error" && (
                        <p className="absolute inset-0 z-10 grid place-content-center bg-surface px-4 text-center text-sm text-muted" role="alert">
                            Не удалось загрузить материал. Перезагрузите его или откройте отдельно.
                        </p>
                    )}
                    <iframe
                        key={attempt}
                        ref={frame}
                        className="relative block h-full w-full border-0"
                        src={`/math-content/${resource.slug}/index.html`}
                        title={resource.title}
                        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads"
                        referrerPolicy="no-referrer"
                        allowFullScreen
                        onLoad={() => setStatus("loaded")}
                        onError={() => setStatus("error")}
                    />
                </div>
            </div>
            <p className="text-xs leading-relaxed text-muted">
                Автор материала —{" "}
                <a className="underline underline-offset-4 hover:text-foreground" href="https://github.com/mirrorsilence" target="_blank" rel="noopener noreferrer">mirrorsilence</a>.
                {" "}Для оценки пройдите тест в Sprout.
            </p>
        </div>
    );
}

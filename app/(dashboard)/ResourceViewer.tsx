"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getMathResource, mathResourcePath, type MathResource } from "@/lib/math-resources";

const progressKeys: Record<string, string> = {
    "calculus-10": "calculus-10-progress-v1",
    "trigonometry": "trigonometry-progress-v1",
    "perpendicular-iso": "perp-iso-v1",
    "kombinatorika": "komb-score",
    "atlas-formul": "atlas-formul-learned-v1",
};

// Routes inside a material that has them, such as "#/trig/unit" in the atlas.
const ROUTE = /^#\/[\w-]*(?:\/[\w-]+)?$/;

function sendViewport(iframe: HTMLIFrameElement | null, scrollOnly = false) {
    iframe?.contentWindow?.postMessage({
        type: "sprout-math:viewport",
        top: Math.max(0, -iframe.getBoundingClientRect().top),
        height: window.innerHeight,
        scrollOnly,
    }, "*");
}

type Props = {
    resource: MathResource,
    // Atlas topic to start on.
    topic?: string,
    // Mirror the inner route in the address bar, so that a topic can be linked to.
    syncRoute?: boolean,
};

export default function ResourceViewer({ resource, topic, syncRoute = false }: Props) {
    const router = useRouter();
    const frame = useRef<HTMLIFrameElement>(null);
    const currentPath = useRef<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [height, setHeight] = useState<number>();
    const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

    useEffect(() => {
        const progressKey = progressKeys[resource.slug];
        const storageKey = `sprout:math:${resource.slug}:${progressKey}`;
        let animationFrame = 0;

        function requestLayout(event?: Event) {
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(() => sendViewport(frame.current, event?.type === "scroll"));
        }

        function syncFrame(event: MessageEvent) {
            const iframe = frame.current;
            const contentWindow = iframe?.contentWindow;
            if (!iframe || !contentWindow || event.source !== contentWindow || event.origin !== "null") return;

            const data = event.data ?? {};
            const { type, key, value } = data;
            if (type === "sprout-math:layout") {
                const { path, height: contentHeight } = data;
                if (typeof path !== "string" || !path.startsWith(`/math-content/${resource.slug}/`)) return;
                if (typeof contentHeight !== "number" || !Number.isFinite(contentHeight) || contentHeight < 1 || contentHeight > 100_000) return;
                if (currentPath.current !== null && currentPath.current !== path && iframe.getBoundingClientRect().top < 0) {
                    iframe.scrollIntoView({ block: "start" });
                }
                currentPath.current = path;
                setHeight(Math.ceil(contentHeight));
                setStatus("loaded");
                return;
            }
            if (type === "sprout-math:scroll") {
                if (typeof data.top === "number" && Number.isFinite(data.top) && data.top >= 0 && data.top <= iframe.offsetHeight) {
                    window.scrollBy({ top: iframe.getBoundingClientRect().top + data.top - 16, behavior: "instant" });
                }
                return;
            }
            if (type === "sprout-math:open") {
                if (typeof data.slug === "string" && getMathResource(data.slug)) router.push(mathResourcePath(data.slug));
                return;
            }
            if (type === "sprout-math:route") {
                if (!syncRoute || typeof data.hash !== "string" || !ROUTE.test(data.hash)) return;
                const hash = data.hash === "#/" ? "" : data.hash;
                if (hash !== location.hash) history.replaceState(null, "", hash || location.pathname + location.search);
                return;
            }
            if (!progressKey) return;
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

        window.addEventListener("message", syncFrame);
        window.addEventListener("scroll", requestLayout, { passive: true });
        window.addEventListener("resize", requestLayout);
        requestLayout();
        return () => {
            window.removeEventListener("message", syncFrame);
            window.removeEventListener("scroll", requestLayout);
            window.removeEventListener("resize", requestLayout);
            cancelAnimationFrame(animationFrame);
        };
    }, [attempt, resource.slug, router, syncRoute]);

    // The server never sees the hash, so a linked topic is opened after mount.
    useEffect(() => {
        if (!syncRoute) return;

        function openLinkedRoute() {
            if (frame.current && location.hash.length > 1 && ROUTE.test(location.hash)) {
                frame.current.src = `/math-content/${resource.slug}/index.html${location.hash}`;
            }
        }

        openLinkedRoute();
        window.addEventListener("hashchange", openLinkedRoute);
        return () => window.removeEventListener("hashchange", openLinkedRoute);
    }, [attempt, resource.slug, syncRoute]);

    function reload() {
        setStatus("loading");
        setAttempt(value => value + 1);
        currentPath.current = null;
    }

    return (
        <div className="space-y-2">
            <div className="relative">
                {status === "loading" && (
                    <div className="pointer-events-none absolute inset-0 grid place-content-center bg-surface text-sm text-muted" role="status">
                        <span className="flex items-center gap-3">
                            <span className="spinner" aria-hidden="true" /> Загрузка материала…
                        </span>
                    </div>
                )}
                {status === "error" && (
                    <div className="card absolute inset-x-0 top-0 z-10 space-y-2 text-sm" role="alert">
                        <p>Не удалось загрузить материал.</p>
                        <button className="btn-ghost" type="button" onClick={reload}>Повторить</button>
                    </div>
                )}
                <iframe
                    key={attempt}
                    ref={frame}
                    className="relative block w-full border-0"
                    style={{ height: height ?? 520 }}
                    src={`/math-content/${resource.slug}/index.html${topic ? `#/${topic}` : ""}`}
                    title={resource.title}
                    sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads"
                    referrerPolicy="no-referrer"
                    onLoad={() => sendViewport(frame.current)}
                    onError={() => setStatus("error")}
                />
            </div>
            <p className="text-xs leading-relaxed text-muted">
                Автор материала —{" "}
                <a className="underline underline-offset-4 hover:text-foreground" href="https://github.com/mirrorsilence" target="_blank" rel="noopener noreferrer">mirrorsilence</a>.
                {" "}
                <a className="underline underline-offset-4 hover:text-foreground" href={resource.url} target="_blank" rel="noopener noreferrer">Оригинал ↗</a>
            </p>
        </div>
    );
}

export function extractYoutubeId(url: string | null) {
    if (!url?.trim()) return null;

    let youtube: URL;
    try {
        youtube = new URL(url.trim());
    } catch {
        return null;
    }

    if (youtube.protocol !== "https:" && youtube.protocol !== "http:") return null;

    const [, section, pathId] = youtube.pathname.split("/");
    let id: string | null | undefined;
    if (youtube.hostname === "youtu.be") {
        id = section;
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(youtube.hostname)) {
        id = section === "watch" ? youtube.searchParams.get("v") : ["embed", "shorts", "live"].includes(section) ? pathId : null;
    }

    return id && /^[\w-]{11}$/.test(id) ? id : null;
}
export const QUESTION_TYPE_LABELS: Record<string, string> = {
    single: "Один вариант",
    multiple: "Несколько вариантов",
    short_answer: "Короткий ответ",
}

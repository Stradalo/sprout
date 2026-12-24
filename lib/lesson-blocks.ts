import { atlasTopicTitle } from "./atlas-topics";
import { formulaAtlas, getMathResource, mathResourcePath } from "./math-resources";
import { extractYoutubeId } from "./utils";

// Every lesson, whoever made it, is an ordered list of these blocks.
export type LessonBlock =
    | { type: "text", text: string }
    | { type: "video", youtubeId: string }
    | { type: "material", slug: string, topic?: string }

export type LessonKind = LessonBlock["type"]

export const LESSON_KIND_LABELS: Record<LessonKind, string> = {
    video: "Видео",
    material: "Интерактив",
    text: "Конспект",
}

const MATERIAL_LINE = /^\/lessons\/materials\/([\w-]+)(?:#\/([\w-]+\/[\w-]+))?$/;

// Blocks are stored inside the markdown itself: a link to a video or to an
// interactive material standing alone on its line is an embed. Lessons written
// before blocks existed are therefore already valid, with no migration.
function parseEmbed(line: string): LessonBlock | null {
    // Four spaces of indentation mean a code block in markdown.
    if (/^( {4}|\t)/.test(line)) return null;

    const value = line.trim();
    const material = MATERIAL_LINE.exec(value);

    if (material) {
        const [, slug, topic] = material;
        if (!getMathResource(slug)) return null;
        if (topic && (slug !== formulaAtlas.slug || !atlasTopicTitle(topic))) return null;
        return topic ? { type: "material", slug, topic } : { type: "material", slug };
    }

    const youtubeId = /^https?:\/\/\S+$/.test(value) ? extractYoutubeId(value) : null;
    return youtubeId ? { type: "video", youtubeId } : null;
}

// Tracks ``` and ~~~ fences: returns the fence still open after this line.
function nextFence(open: string | null, line: string) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!marker) return open;

    const [, fence, rest] = marker;
    if (open === null) return fence[0] === "`" && rest.includes("`") ? null : fence;
    return fence[0] === open[0] && fence.length >= open.length && rest.trim() === "" ? null : open;
}

// youtube_id is where the single video of an older lesson lives. It goes last,
// as it always did, unless the content already places that video itself.
export function parseLessonBlocks(content: string | null, youtubeId: string | null = null): LessonBlock[] {
    const blocks: LessonBlock[] = [];
    let text: string[] = [];
    let fence: string | null = null;

    function flushText() {
        const value = text.join("\n").replace(/^(?:[ \t]*\n)+/, "").trimEnd();
        if (value) blocks.push({ type: "text", text: value });
        text = [];
    }

    for (const line of (content ?? "").split(/\r?\n/)) {
        const embed = fence === null ? parseEmbed(line) : null;

        if (embed) {
            flushText();
            blocks.push(embed);
            continue;
        }

        fence = nextFence(fence, line);
        text.push(line);
    }
    flushText();

    if (youtubeId && !blocks.some(block => block.type === "video" && block.youtubeId === youtubeId)) {
        blocks.push({ type: "video", youtubeId });
    }

    return blocks;
}

export function serializeLessonBlocks(blocks: LessonBlock[]) {
    return blocks.map(block => {
        if (block.type === "video") return `https://www.youtube.com/watch?v=${block.youtubeId}`;
        if (block.type === "material") return mathResourcePath(block.slug, block.topic);

        // An unclosed code fence would swallow every block after it.
        const fence = block.text.split(/\r?\n/).reduce(nextFence, null as string | null);
        return fence === null ? block.text : `${block.text}\n${fence}`;
    }).filter(value => value.trim() !== "").join("\n\n");
}

export function firstVideoId(blocks: LessonBlock[]) {
    return blocks.find(block => block.type === "video")?.youtubeId ?? null;
}

export function lessonKinds(blocks: LessonBlock[]): LessonKind[] {
    return (["video", "material", "text"] as const).filter(kind => blocks.some(block => block.type === kind));
}

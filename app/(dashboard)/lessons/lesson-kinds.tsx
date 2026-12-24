import { LESSON_KIND_LABELS, type LessonKind } from "@/lib/lesson-blocks";

export default function LessonKinds({ kinds }: { kinds: LessonKind[] }) {
    return kinds.map(kind => (
        <span className={kind === "text" ? "badge-muted" : "badge-success"} key={kind}>{LESSON_KIND_LABELS[kind]}</span>
    ));
}

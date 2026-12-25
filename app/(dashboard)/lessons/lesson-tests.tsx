import { cache } from "react";
import Link from "next/link";
import createServerClient from "@/lib/supabase/server";
import LinkPending from "@/app/(dashboard)/LinkPending";

const getTests = cache(async (slug: string) => {
    const supabase = await createServerClient();
    const { data: tests, error } = await supabase
        .from("tests")
        .select("id, title, description")
        .eq("material_slug", slug)
        .eq("published", true)
        .order("title");

    // The lesson stays useful on its own, so it never fails because of its tests.
    if (error) console.error("Lesson tests failed:", error.message);
    return tests ?? [];
});

// The tests come after the lesson, which can be long, so its header points there.
export async function LessonTestsLink({ slug }: { slug: string }) {
    const tests = await getTests(slug);
    if (!tests.length) return null;

    return <a className="badge-success hover:underline" href="#lesson-tests">{tests.length > 1 ? "К тестам" : "К тесту"} ↓</a>;
}

// Published tests of a built-in lesson, with the reader's best result on each.
export default async function LessonTests({ slug }: { slug: string }) {
    const tests = await getTests(slug);
    if (!tests.length) return null;

    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: attempts } = user
        ? await supabase
            .from("attempts")
            .select("test_id, score, total")
            .eq("student_id", user.id)
            .in("test_id", tests.map(test => test.id))
        : { data: null };

    const best = new Map<string, number>();
    for (const { test_id, score, total } of attempts ?? []) {
        const percent = total ? Math.round(score / total * 100) : 0;
        best.set(test_id, Math.max(percent, best.get(test_id) ?? 0));
    }

    return (
        <section aria-labelledby="lesson-tests-title" className="scroll-mt-20 space-y-3" id="lesson-tests">
            <h2 className="section-title" id="lesson-tests-title">Проверьте себя</h2>
            <ul className={tests.length > 1 ? "grid gap-3 sm:grid-cols-2" : undefined}>
                {tests.map(test => (
                    <li key={test.id}>
                        <Link className="card-link flex h-full items-center justify-between gap-4" href={`/tests/${test.id}`}>
                            <span className="space-y-1">
                                <span className="block font-medium text-foreground">{test.title}</span>
                                {test.description && <span className="block text-sm text-muted">{test.description}</span>}
                            </span>
                            <span className="flex shrink-0 items-center gap-2">
                                <LinkPending />
                                {best.has(test.id) && <span className="badge-success">Лучший: {best.get(test.id)}%</span>}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

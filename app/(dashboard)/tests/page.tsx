import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formulaAtlas, materialGroups, mathMaterials } from "@/lib/math-resources";
import { bestResults, countLabel, scoreBadge } from "@/lib/results";
import createServerClient from "@/lib/supabase/server"
import type { Test } from "@/lib/types";
import LinkPending from "@/app/(dashboard)/LinkPending";

export const metadata: Metadata = { title: "Тесты | Sprout" };

type TestItem = Test & { questions: { count: number }[] }

// The same sections as in the list of lessons, then the tests of the atlas.
function sectionOf(test: Test) {
    if (test.material_slug === formulaAtlas.slug) return formulaAtlas.title
    const group = mathMaterials.find(material => material.slug === test.material_slug)?.group
    return materialGroups.find(({ id }) => id === group)?.title ?? "Общие тесты"
}

const SECTIONS = ["Общие тесты", ...materialGroups.map(group => group.title), formulaAtlas.title]

export default async function Tests() {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const [{ data: tests, error }, { data: attempts }] = await Promise.all([
        supabase.from('tests').select('*, questions(count)').eq("published", true).order("title").returns<TestItem[]>(),
        supabase.from('attempts').select('test_id, score, total').eq('student_id', user.id),
    ])

    if (error) {
        console.error("Tests failed:", error.message)
        return <p className="form-error">Не удалось загрузить тесты. Обновите страницу.</p>;
    }

    const best = bestResults(attempts ?? [])
    const sections = SECTIONS
        .map(title => ({ title, tests: tests.filter(test => sectionOf(test) === title) }))
        .filter(section => section.tests.length > 0)

    return (
        <div className="mx-auto max-w-5xl space-y-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="page-title">Тесты</h1>
                {tests.length > 0 && (
                    <p className="text-sm text-muted">Пройдено { tests.filter(test => best.has(test.id)).length } из { tests.length }</p>
                )}
            </div>

            {tests.length === 0 && (
                <div className="empty-state">
                    <span className="empty-state-icon">📝</span>
                    <p className="empty-state-title">Пока нет доступных тестов</p>
                </div>
            )}

            {sections.map(section => (
                <section className="space-y-3" key={section.title}>
                    <h2 className="section-title">{ section.title }</h2>
                    <ul className="grid gap-3 md:grid-cols-2">
                        {section.tests.map(t => {
                            const result = best.get(t.id)

                            return (
                                <li key={t.id}>
                                    <Link href={`/tests/${t.id}`} className="card-link flex h-full items-start justify-between gap-3">
                                        <span className="min-w-0 space-y-1">
                                            <span className="block font-medium text-foreground">{ t.title }</span>
                                            {t.description && <span className="block text-sm text-muted">{ t.description }</span>}
                                            <span className="block text-xs text-muted">
                                                { countLabel(t.questions[0]?.count ?? 0, ["вопрос", "вопроса", "вопросов"]) }
                                            </span>
                                        </span>
                                        <span className="flex shrink-0 items-center gap-2">
                                            <LinkPending />
                                            {result !== undefined && <span className={scoreBadge(result)}>Лучший: { result }%</span>}
                                        </span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </section>
            ))}
        </div>
    );
}

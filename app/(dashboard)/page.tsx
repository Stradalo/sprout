import Link from "next/link";
import { getRole, requireUser } from "@/lib/auth";
import { formulaAtlas, mathResourcePath } from "@/lib/math-resources";
import { bestResults } from "@/lib/results";
import createServerClient from "@/lib/supabase/server";
import AttemptList, { type AttemptItem } from "./AttemptList";
import LinkPending from "./LinkPending";

const RECENT = 5

type AttemptRow = Omit<AttemptItem, "title"> & { tests: { title: string } | null }

function Tile({ href, title, text }: { href: string, title: string, text: string }) {
    return (
        <Link href={href} className="card-link space-y-1">
            <span className="flex items-center justify-between gap-2">
                <span className="section-title">{ title }</span>
                <LinkPending />
            </span>
            <span className="block text-sm leading-relaxed text-muted">{ text }</span>
        </Link>
    )
}

export default async function Home() {
    const [user, supabase] = await Promise.all([requireUser(), createServerClient()])

    const attempts = () => supabase
        .from('attempts')
        .select('id, test_id, score, total, created_at, tests(title)')
        .order('created_at', { ascending: false })

    const [role, { data: tests }, { data: own, error: errorOwn }, { data: students, error: errorStudents }] = await Promise.all([
        getRole(),
        supabase.from('tests').select('id').eq('published', true),
        attempts().eq('student_id', user.id).returns<AttemptRow[]>(),
        // RLS leaves only attempts on the tests this teacher wrote, and none for
        // a student.
        attempts().neq('student_id', user.id).limit(RECENT).returns<AttemptRow[]>(),
    ])

    const isTeacher = role === "teacher"
    const error = isTeacher ? errorStudents : errorOwn
    if (error) console.error("Home attempts failed:", error)

    const recent = ((isTeacher ? students : own) ?? [])
        .slice(0, RECENT)
        .map(a => ({ ...a, title: a.tests?.title ?? "Тест" }))

    const passed = bestResults(own ?? [])
    const total = tests?.length ?? 0
    const done = (tests ?? []).filter(test => passed.has(test.id)).length

    return (
        <div className="mx-auto max-w-5xl space-y-8">
            <h1 className="sr-only">Главная</h1>

            <div className="grid gap-4 md:grid-cols-3">
                <Tile href="/lessons" title="Уроки" text="Конспекты, видео и интерактивные занятия." />
                <Tile href="/tests" title="Тесты" text={total === 0 ? "Проверьте, что запомнилось." : `Пройдено ${done} из ${total}.`} />
                <Tile href={mathResourcePath(formulaAtlas.slug)} title={formulaAtlas.title} text="Нужная формула — поиском или на карте." />
            </div>

            {isTeacher && (
                <div className="flex flex-wrap gap-2">
                    <Link className="btn-primary" href="/manage-lessons/new">Новый урок</Link>
                    <Link className="btn-ghost border border-border" href="/manage-tests/new">Новый тест</Link>
                </div>
            )}

            <section className="space-y-3" aria-labelledby="recent-title">
                <div className="flex items-center justify-between gap-4">
                    <h2 className="section-title" id="recent-title">{ isTeacher ? "Последние работы учеников" : "Последние результаты" }</h2>
                    {recent.length > 0 && (
                        <Link className="text-sm text-muted hover:text-foreground hover:underline" href={isTeacher ? "/students-results" : "/my-results"}>Все результаты</Link>
                    )}
                </div>
                {error ? (
                    <p className="form-error">Не удалось загрузить результаты. Обновите страницу.</p>
                ) : recent.length > 0 ? (
                    <AttemptList attempts={recent} />
                ) : (
                    <p className="card text-sm text-muted">
                        { isTeacher
                            ? "Здесь появятся работы, когда ученики пройдут ваши тесты."
                            : "Вы ещё не проходили тесты. Начните с урока: тест по теме ждёт в конце занятия." }
                    </p>
                )}
            </section>
        </div>
    );
}

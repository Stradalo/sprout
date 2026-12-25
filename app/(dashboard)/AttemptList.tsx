import Link from "next/link";
import { percentOf, scoreBadge } from "@/lib/results";
import LinkPending from "./LinkPending";
import LocalTime from "./LocalTime";

export type AttemptItem = {
    id: string,
    test_id: string,
    score: number,
    total: number,
    created_at: string,
    title: string,
    student?: string,
}

export default function AttemptList({ attempts }: { attempts: AttemptItem[] }) {
    return (
        <ul className="space-y-2">
            {attempts.map(a => {
                const percent = percentOf(a)

                return (
                    <li key={a.id}>
                        <Link href={`/tests/${a.test_id}/result/${a.id}`} className="card-link flex items-center justify-between gap-4 py-3">
                            <span className="min-w-0 space-y-0.5">
                                <span className="block font-medium text-foreground">{ a.title }</span>
                                <span className="block text-sm text-muted">
                                    { a.student && <span className="break-all">{ a.student }, </span> }
                                    <LocalTime value={a.created_at} />
                                </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2">
                                <LinkPending />
                                <span className={scoreBadge(percent)}>{ a.score } из { a.total } ({ percent }%)</span>
                            </span>
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}

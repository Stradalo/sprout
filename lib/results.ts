import type { Attempt } from "./types";

export function percentOf({ score, total }: Pick<Attempt, "score" | "total">) {
    return total === 0 ? 0 : Math.round(score / total * 100)
}

// Best result in percent for every test that has been taken.
export function bestResults(attempts: Pick<Attempt, "test_id" | "score" | "total">[]) {
    const best = new Map<string, number>()
    for (const attempt of attempts) {
        best.set(attempt.test_id, Math.max(percentOf(attempt), best.get(attempt.test_id) ?? 0))
    }
    return best
}

export function scoreBadge(percent: number) {
    return percent >= 50 ? "badge-success" : "badge-muted"
}

const plural = new Intl.PluralRules("ru")

// countLabel(3, ["вопрос", "вопроса", "вопросов"]) -> "3 вопроса"
export function countLabel(count: number, [one, few, many]: [string, string, string]) {
    const form = plural.select(count)
    return `${count} ${form === "one" ? one : form === "few" ? few : many}`
}

import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import TestForm from "../test-form";

export const metadata: Metadata = { title: "Новый тест | Sprout" };

export default async function NewTest() {
    await requireTeacher()

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div className="space-y-2">
                <Link href="/manage-tests" className="text-sm text-muted hover:text-foreground hover:underline">← Мои тесты</Link>
                <h1 className="page-title">Новый тест</h1>
                <p className="text-sm text-muted">Вопросы добавите на следующем шаге. Ученики увидят тест, когда вы его опубликуете.</p>
            </div>
            <div className="card">
                <TestForm />
            </div>
        </div>
    );
}

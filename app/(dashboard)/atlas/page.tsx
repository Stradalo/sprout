import type { Metadata } from "next";
import { formulaAtlas } from "@/lib/math-resources";
import MathResourcePage from "../MathResourcePage";

export const metadata: Metadata = {
    title: "Атлас формул | Sprout",
    description: formulaAtlas.description,
};

export default function AtlasPage() {
    return <MathResourcePage resource={formulaAtlas} atlas />;
}

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

// Renders lesson content written as markdown with LaTeX formulas: $x^2$ inline,
// $$...$$ as a block.
//
// There is no rehype-raw here on purpose, so react-markdown escapes any html in
// the source instead of rendering it — a pasted <script> stays visible text and
// no sanitizer is needed. KaTeX runs untrusted too (trust defaults to false),
// which closes its \href and \html* escape hatches.
//
// No "use client": the student page renders this on the server, the editor
// preview renders the very same component in the browser, so a preview cannot
// drift from what a student sees.
export default function LessonContent({ content }: { content: string }) {
    return (
        <div className="lesson-prose">
            <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[[rehypeKatex, { throwOnError: false }]]}
            >
                { content }
            </ReactMarkdown>
        </div>
    )
}

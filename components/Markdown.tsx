"use client";

import { memo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

function Code({ children, language }: { children: React.ReactNode; language?: string }) {
  const pre = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState<"sí" | "no" | null>(null);
  const copy = async () => {
    try { await navigator.clipboard.writeText((pre.current?.textContent ?? "").replace(/\n$/, "")); setCopied("sí"); }
    catch { setCopied("no"); }
    setTimeout(() => setCopied(null), 1400);
  };
  return (
    <div className="nota-codigo">
      <div className="nota-codigo-barra">
        <span>{language ?? "texto"}</span>
        <button type="button" onClick={copy}>{copied === "sí" ? "¡Copiado!" : copied === "no" ? "No se pudo" : "Copiar"}</button>
      </div>
      <pre ref={pre}>{children}</pre>
    </div>
  );
}

/** A note's text. HTML written inside it is shown as text, never run. */
export default memo(function Markdown({ text }: { text: string }) {
  return (
    <div className="nota">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
          pre: ({ children, node }) => {
            const code = node?.children[0];
            const names = code?.type === "element" ? code.properties.className : undefined;
            const language = Array.isArray(names) ? names.map(String).find(n => n.startsWith("language-"))?.slice(9) : undefined;
            return <Code language={language}>{children}</Code>;
          },
        }}
      >{text}</ReactMarkdown>
    </div>
  );
});

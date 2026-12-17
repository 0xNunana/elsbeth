import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

// remark-breaks keeps single line breaks, which poems depend on. Raw HTML in
// the source is not rendered, so content can't inject markup.
export function PostContent({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        // Theme colours instead of the typography plugin's greys, so the text
        // follows light/dark. Poems rely on generous line height.
        "prose max-w-none font-body text-[20px] leading-[1.75] text-foreground md:text-[23px]",
        "prose-p:text-foreground prose-li:text-foreground prose-strong:text-foreground",
        "prose-headings:font-display prose-headings:font-normal prose-headings:text-foreground",
        "prose-a:text-highlight prose-blockquote:border-l-border prose-blockquote:text-muted-foreground",
        "prose-hr:border-border prose-code:text-foreground",
        className
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}

// Plain-text lines from a post's Markdown, for previews (the featured piece on
// the home page). Drops headings, quote and list markers, emphasis and links.
export function previewLines(markdown: string, count: number): string[] {
  return markdown
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/, "")
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/(\*\*|__|\*|_|~~|`)/g, "")
        .trim()
    )
    .filter(Boolean)
    .slice(0, count);
}

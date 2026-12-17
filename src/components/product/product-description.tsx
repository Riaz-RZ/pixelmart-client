function formatInline(value: string) {
  return value
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[(.+?)\]\((.+?)\)/g, "$1");
}

export function ProductDescription({ markdown }: { markdown: string }) {
  const blocks = markdown.split(/\n\s*\n/);

  return (
    <div className="space-y-4 text-sm leading-7 text-muted-foreground">
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n");
        const listItems = lines.filter((line) => line.trim().startsWith("- "));

        if (listItems.length === lines.length) {
          return (
            <ul key={blockIndex} className="list-disc space-y-1 pl-5">
              {listItems.map((line, lineIndex) => (
                <li key={lineIndex}>{formatInline(line.trim().replace(/^-\s*/, ""))}</li>
              ))}
            </ul>
          );
        }

        return lines.map((line, lineIndex) => {
          const text = line.trim();
          if (!text) return null;
          if (text.startsWith("### ")) {
            return (
              <h3 key={`${blockIndex}-${lineIndex}`} className="mt-6 font-display text-lg font-semibold text-foreground">
                {formatInline(text.slice(4))}
              </h3>
            );
          }
          if (text.startsWith("## ")) {
            return (
              <h2 key={`${blockIndex}-${lineIndex}`} className="font-display text-xl font-semibold text-foreground">
                {formatInline(text.slice(3))}
              </h2>
            );
          }
          if (text.startsWith("- ")) {
            return (
              <p key={`${blockIndex}-${lineIndex}`} className="pl-3">
                - {formatInline(text.slice(2))}
              </p>
            );
          }
          return <p key={`${blockIndex}-${lineIndex}`}>{formatInline(text)}</p>;
        });
      })}
    </div>
  );
}

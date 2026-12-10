function InlineContent({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
    if (link) return <a key={index} href={link[2]}>{link[1]}</a>;
    return part;
  });
}

export function InstitutionalContent({ text }: { text: string }) {
  return (
    <div className="institutional-content">
      {text.split(/\r?\n\s*\r?\n/).filter(Boolean).map((block, index) => {
        const heading = block.match(/^#{2,3} (.+)$/);
        if (heading) {
          return <h2 key={index}><InlineContent text={heading[1]} /></h2>;
        }
        const lines = block.split(/\r?\n/);
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index}>
              {lines.map((line, itemIndex) => (
                <li key={itemIndex}><InlineContent text={line.slice(2)} /></li>
              ))}
            </ul>
          );
        }
        return <p key={index}><InlineContent text={block} /></p>;
      })}
    </div>
  );
}

import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-black/10 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      tokens.push(
        <a
          key={key++}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="underline decoration-2 underline-offset-2 text-blue-600 dark:text-blue-400 hover:opacity-80"
        >
          {match[2]}
        </a>
      );
    } else if (token.startsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const MarkdownContent: React.FC<{ content: string; compact?: boolean }> = ({
  content,
  compact = false,
}) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <pre
          key={`code-${i}`}
          className="my-2 overflow-x-auto rounded-lg bg-zinc-900 p-2.5 font-mono text-xs text-zinc-100"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="mt-2 mb-1 text-sm font-bold tracking-tight">
          {renderInline(line.slice(4))}
        </h3>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="mt-2 mb-1 text-base font-bold tracking-tight">
          {renderInline(line.slice(3))}
        </h2>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h1 key={i} className="mt-2 mb-1 text-lg font-bold tracking-tight">
          {renderInline(line.slice(2))}
        </h1>
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={i}
          className="my-1.5 rounded-lg bg-black/5 dark:bg-white/5 px-3 py-1.5 italic opacity-85"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
    } else if (/^[-*]\s+/.test(line.trim())) {
      elements.push(
        <li key={i} className="ml-4 list-disc">
          {renderInline(line.trim().replace(/^[-*]\s+/, ''))}
        </li>
      );
    } else if (/^\d+\.\s+/.test(line.trim())) {
      elements.push(
        <li key={i} className="ml-4 list-decimal">
          {renderInline(line.trim().replace(/^\d+\.\s+/, ''))}
        </li>
      );
    } else if (line.trim() === '') {
      if (!compact) elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(
        <p key={i} className="leading-relaxed">
          {renderInline(line)}
        </p>
      );
    }
    i++;
  }

  return (
    <div className={compact ? 'space-y-1 text-xs' : 'space-y-1.5 text-sm'}>
      {elements}
    </div>
  );
};

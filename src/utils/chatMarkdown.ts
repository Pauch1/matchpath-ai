export type InlineSpan = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
};

export type RichBlock =
  | { type: 'heading'; spans: InlineSpan[] }
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'list'; items: InlineSpan[][] };

export function parseInlineSpans(line: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) spans.push({ text: line.slice(lastIndex, match.index) });
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) spans.push({ text: token.slice(2, -2), bold: true });
    else if (token.startsWith('`') && token.endsWith('`')) spans.push({ text: token.slice(1, -1), code: true });
    else if (token.startsWith('*') && token.endsWith('*')) spans.push({ text: token.slice(1, -1), italic: true });
    else spans.push({ text: token });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) spans.push({ text: line.slice(lastIndex) });
  return spans.length ? spans : [{ text: line }];
}

export function parseChatBlocks(raw: string): RichBlock[] {
  const blocks: RichBlock[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let listItems: InlineSpan[][] = [];
  const flushList = () => {
    if (listItems.length) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    if (/^#{1,4}\s+/.test(trimmed)) {
      flushList();
      blocks.push({ type: 'heading', spans: parseInlineSpans(trimmed.replace(/^#{1,4}\s+/, '')) });
      continue;
    }
    if (/^(?:[-*•]|\d+\.)\s+/.test(trimmed)) {
      listItems.push(parseInlineSpans(trimmed.replace(/^(?:[-*•]|\d+\.)\s+/, '')));
      continue;
    }
    flushList();
    blocks.push({ type: 'paragraph', spans: parseInlineSpans(trimmed) });
  }
  flushList();
  return blocks;
}

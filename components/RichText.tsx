import type { ReactNode } from "react";

type Props = {
  text: string;
  className?: string;
};

type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

/** Renders Markdown-lite: `##` headings, **bold**, *italic*, `code`, [links](url), `-` bullets, `1.` numbers. */
export function RichText({ text, className }: Props) {
  const blocks = parseBlocks(text);
  if (!blocks.length) return null;

  return (
    <div className={className}>
      {blocks.map((block, i) => {
        if (block.type === "h") {
          return <h4 key={i}>{parseInline(block.text)}</h4>;
        }
        if (block.type === "p") {
          return <p key={i}>{parseInline(block.text)}</p>;
        }
        const Tag = block.type;
        return (
          <Tag key={i}>
            {block.items.map((item, j) => (
              <li key={j}>{parseInline(item)}</li>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}

function parseBlocks(text: string): Block[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushPara = () => {
    if (!para.length) return;
    blocks.push({ type: "p", text: para.join("\n") });
    para = [];
  };

  const flushList = () => {
    if (!list) return;
    blocks.push(list);
    list = null;
  };

  for (const line of lines) {
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+\.\s+(.*)$/);

    const heading = line.match(/^##(?!#)\s+(.+)$/);
    if (heading) {
      flushPara();
      flushList();
      blocks.push({ type: "h", text: heading[1] });
      continue;
    }

    if (bullet) {
      flushPara();
      if (list?.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(bullet[1]);
      continue;
    }

    if (numbered) {
      flushPara();
      if (list?.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(numbered[1]);
      continue;
    }

    if (line.trim() === "") {
      flushPara();
      flushList();
      continue;
    }

    flushList();
    para.push(line);
  }

  flushPara();
  flushList();
  return blocks;
}

const TOKEN =
  /(\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|\*([^*]+)\*|___([^_]+)___|__([^_]+)__|_([^_]+)_|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\))/g;

function parseInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));

    if (match[2] !== undefined) {
      nodes.push(
        <strong key={key}>
          <em>{match[2]}</em>
        </strong>,
      );
    } else if (match[3] !== undefined) {
      nodes.push(<strong key={key}>{match[3]}</strong>);
    } else if (match[4] !== undefined) {
      nodes.push(<em key={key}>{match[4]}</em>);
    } else if (match[5] !== undefined) {
      nodes.push(
        <strong key={key}>
          <em>{match[5]}</em>
        </strong>,
      );
    } else if (match[6] !== undefined) {
      nodes.push(<strong key={key}>{match[6]}</strong>);
    } else if (match[7] !== undefined) {
      nodes.push(<em key={key}>{match[7]}</em>);
    } else if (match[8] !== undefined) {
      nodes.push(<code key={key}>{match[8]}</code>);
    } else if (match[9] !== undefined && match[10] !== undefined) {
      const href = safeHref(match[10]);
      nodes.push(
        href ? (
          <a key={key} href={href} target="_blank" rel="noopener noreferrer">
            {match[9]}
          </a>
        ) : (
          match[9]
        ),
      );
    }

    key += 1;
    last = index + match[0].length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw, "https://example.invalid");
    if (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "mailto:") {
      return raw;
    }
  } catch {
    /* ignore */
  }
  return null;
}

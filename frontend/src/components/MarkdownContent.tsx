'use client';

import type { ReactNode } from 'react';

type MarkdownContentProps = {
  content: string;
  className?: string;
};

/**
 * 将常见 Markdown 子集渲染为 React 节点（标题、列表、粗体、行内代码）。
 */
const renderInline = (text: string, keyPrefix: string): ReactNode[] => {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-code-${index}`}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.92em] text-slate-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      nodes.push(
        <strong key={`${keyPrefix}-bold-${index}`} className="font-semibold text-slate-950">
          {token.slice(2, -2)}
        </strong>
      );
    }

    lastIndex = match.index + token.length;
    index += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [text];
};

/**
 * 轻量 Markdown 渲染组件，用于 AI 生成资源详情。
 */
export function MarkdownContent({ content, className = '' }: MarkdownContentProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let blockIndex = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${blockIndex}`} className="list-disc space-y-1 pl-5 text-sm leading-7 text-slate-700">
        {listItems.map((item, index) => (
          <li key={`${blockIndex}-${index}`}>{renderInline(item, `li-${blockIndex}-${index}`)}</li>
        ))}
      </ul>
    );
    listItems = [];
    blockIndex += 1;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (!line.trim()) {
      flushList();
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClass =
        level === 1
          ? 'text-xl font-semibold text-slate-950'
          : level === 2
            ? 'text-lg font-semibold text-slate-950'
            : 'text-base font-semibold text-slate-900';

      blocks.push(
        <p key={`h-${blockIndex}`} className={headingClass}>
          {renderInline(text, `h-${blockIndex}`)}
        </p>
      );
      blockIndex += 1;
      continue;
    }

    const listMatch = line.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      listItems.push(listMatch[1]);
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p-${blockIndex}`} className="text-sm leading-7 text-slate-700">
        {renderInline(line, `p-${blockIndex}`)}
      </p>
    );
    blockIndex += 1;
  }

  flushList();

  return <div className={`space-y-3 ${className}`.trim()}>{blocks}</div>;
}

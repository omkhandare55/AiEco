import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';

interface ChatMarkdownProps {
  text: string;
  onApplyCode?: (code: string) => void;
}

function renderInline(line: string, keyPrefix: string) {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          style={{
            background: 'rgba(255,255,255,0.1)',
            padding: '0.1rem 0.35rem',
            borderRadius: 5,
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78em',
            color: '#9fd9b9',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={`${keyPrefix}-b-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function CodeCard({
  lang,
  code,
  onApplyCode,
}: {
  lang: string;
  code: string;
  onApplyCode?: (code: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const looksCpp =
    ['cpp', 'c++', 'c', 'ino', 'arduino'].includes(lang.toLowerCase()) ||
    code.includes('void setup()');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={{ margin: '0.6rem 0', borderRadius: 10, border: '1px solid #2b3242', overflow: 'hidden', background: '#07090d' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.7rem', background: '#11151f', borderBottom: '1px solid #252c3b' }}>
        <span className="mono" style={{ fontSize: '0.64rem', color: '#89b8ff', textTransform: 'uppercase' }}>
          {lang || 'code'}
        </span>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {looksCpp && onApplyCode && (
            <button
              type="button"
              onClick={() => onApplyCode(code)}
              style={{
                border: '1px solid #2d9b6d',
                background: '#163428',
                color: '#8bffbd',
                borderRadius: 6,
                padding: '0.18rem 0.5rem',
                fontSize: '0.66rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              Load in Firmware <ArrowUpRight size={11} />
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            style={{
              border: '1px solid #353b4a',
              background: '#1b202b',
              color: '#e6edf3',
              borderRadius: 6,
              padding: '0.18rem 0.5rem',
              fontSize: '0.66rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <pre style={{ margin: 0, padding: '0.75rem', overflowX: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.75rem', lineHeight: 1.5, color: '#e6edf3' }}>
        {code}
      </pre>
    </div>
  );
}

function renderTextSegment(segment: string, segIdx: number) {
  const lines = segment.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Detect Markdown table block
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|') && lines[i + 1].includes('-')) {
      const parseRow = (rowStr: string) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(lines[i]);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseRow(lines[i]));
        i += 1;
      }
      nodes.push(
        <div key={`tbl-${segIdx}-${i}`} style={{ overflowX: 'auto', margin: '0.55rem 0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} style={{ textAlign: 'left', padding: '0.4rem 0.55rem', borderBottom: '1px solid #353c4d', color: '#9ec4ff', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                    {renderInline(h, `th-${segIdx}-${i}-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, ri) => (
                <tr key={ri} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {row.map((cell, ci) => (
                    <td key={ci} style={{ padding: '0.38rem 0.55rem', verticalAlign: 'top' }}>
                      {renderInline(cell, `td-${segIdx}-${i}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const cleanHeading = trimmed.replace(/^#{1,3}\s+/, '');
      nodes.push(
        <div key={`h-${segIdx}-${i}`} style={{ fontWeight: 700, color: '#9ec4ff', marginTop: '0.55rem', marginBottom: '0.2rem', fontSize: '0.9rem' }}>
          {renderInline(cleanHeading, `hd-${segIdx}-${i}`)}
        </div>,
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      nodes.push(
        <div key={`li-${segIdx}-${i}`} style={{ paddingLeft: '0.85rem', position: 'relative', margin: '0.15rem 0' }}>
          <span style={{ position: 'absolute', left: 0, color: '#8bffbd' }}>•</span>
          {renderInline(trimmed.slice(2), `b-${segIdx}-${i}`)}
        </div>,
      );
    } else if (!trimmed) {
      nodes.push(<div key={`sp-${segIdx}-${i}`} style={{ height: '0.35rem' }} />);
    } else {
      nodes.push(
        <div key={`p-${segIdx}-${i}`} style={{ margin: '0.14rem 0' }}>
          {renderInline(line, `tx-${segIdx}-${i}`)}
        </div>,
      );
    }
    i += 1;
  }

  return nodes;
}

export function ChatMarkdown({ text, onApplyCode }: ChatMarkdownProps) {
  const segments = text.split(/(```[a-zA-Z0-9_+.-]*\n[\s\S]*?```)/g);
  return (
    <div style={{ display: 'grid', gap: '0.15rem' }}>
      {segments.map((seg, idx) => {
        const fenceMatch = seg.match(/^```([a-zA-Z0-9_+.-]*)\n([\s\S]*?)```$/);
        if (fenceMatch) {
          return (
            <CodeCard
              key={`code-${idx}`}
              lang={fenceMatch[1]}
              code={fenceMatch[2].trim()}
              onApplyCode={onApplyCode}
            />
          );
        }
        return <div key={`seg-${idx}`}>{renderTextSegment(seg, idx)}</div>;
      })}
    </div>
  );
}

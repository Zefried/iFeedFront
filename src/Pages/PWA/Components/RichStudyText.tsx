import React from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

const TOKEN_REGEX = /(\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$|https?:\/\/[^\s]+)/g;

function formatLinkLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    const label = `${host}${path}`;
    return label.length > 42 ? `${label.slice(0, 39)}...` : label;
  } catch {
    return url.length > 42 ? `${url.slice(0, 39)}...` : url;
  }
}

function renderKatex(expr: string, displayMode: boolean, key: number): React.ReactNode {
  try {
    const html = katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
    if (displayMode) {
      return (
        <span
          key={key}
          className="sa-math-block"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    return (
      <span
        key={key}
        className="sa-math-inline"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return displayMode ? `$$${expr}$$` : `$${expr}$`;
  }
}

interface RichStudyTextProps {
  text: string;
}

/**
 * Renders plain text with:
 * - Display LaTeX math: `$$...$$`
 * - Inline LaTeX math: `$...$`
 * - Clean wrapped clickable URLs: `https://...`
 */
export const RichStudyText: React.FC<RichStudyTextProps> = ({ text }) => {
  const parts = text.split(TOKEN_REGEX);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith("$$") && part.endsWith("$$") && part.length > 4) {
          return renderKatex(part.slice(2, -2), true, idx);
        }
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          return renderKatex(part.slice(1, -1), false, idx);
        }
        if (/^https?:\/\/[^\s]+$/.test(part)) {
          return (
            <a
              key={idx}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              className="sa-inline-link"
              title={part}
            >
              {formatLinkLabel(part)}
            </a>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};

export default RichStudyText;

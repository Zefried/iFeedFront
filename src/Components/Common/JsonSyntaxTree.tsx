import React, { useState, useMemo } from "react";
import { Copy, Check, FileJson } from "lucide-react";

interface JsonSyntaxTreeProps {
  data: any;
  maxHeight?: string;
  title?: string;
}

export const JsonSyntaxTree: React.FC<JsonSyntaxTreeProps> = ({
  data,
  maxHeight = "460px",
  title = "RAW JSON KNOWLEDGE BASE",
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  // Convert JSON to formatted string
  const jsonString = useMemo(() => {
    try {
      return typeof data === "string" ? JSON.stringify(JSON.parse(data), null, 2) : JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  }, [data]);

  // Syntax highlight JSON tokens
  const highlightedTokens = useMemo(() => {
    if (!jsonString) return null;

    // Tokenize JSON regex pattern
    const regex = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}[\],])/g;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(jsonString)) !== null) {
      // Add whitespace or characters before the token
      if (match.index > lastIndex) {
        parts.push(jsonString.substring(lastIndex, match.index));
      }

      const token = match[0];
      const key = `${match.index}-${token}`;

      if (/^"/.test(token)) {
        if (/:$/.test(token)) {
          // Property Key (e.g. "company_name":)
          const keyText = token.replace(/:$/, "");
          parts.push(
            <span key={key} className="syntax-key">
              {keyText}
            </span>
          );
          parts.push(<span key={`${key}-colon`} className="syntax-punctuation">:</span>);
        } else {
          // String Value (e.g. "Acme Interiors")
          parts.push(
            <span key={key} className="syntax-string">
              {token}
            </span>
          );
        }
      } else if (/true|false/.test(token)) {
        // Boolean
        parts.push(
          <span key={key} className="syntax-boolean">
            {token}
          </span>
        );
      } else if (/null/.test(token)) {
        // Null
        parts.push(
          <span key={key} className="syntax-null">
            {token}
          </span>
        );
      } else if (/^-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?$/.test(token)) {
        // Number
        parts.push(
          <span key={key} className="syntax-number">
            {token}
          </span>
        );
      } else {
        // Punctuation { } [ ] ,
        parts.push(
          <span key={key} className="syntax-punctuation">
            {token}
          </span>
        );
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < jsonString.length) {
      parts.push(jsonString.substring(lastIndex));
    }

    return parts;
  }, [jsonString]);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="syntax-code-box">
      {/* Header Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 14px",
          background: "#141417",
          borderBottom: "1px solid #27272a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <FileJson size={14} color="#38bdf8" />
          <span style={{ fontSize: "11px", fontWeight: 600, color: "#e4e4e7", letterSpacing: "0.5px" }}>
            {title}
          </span>
          <span
            style={{
              fontSize: "10px",
              padding: "2px 6px",
              borderRadius: "4px",
              background: "#27272a",
              color: "#a1a1aa",
            }}
          >
            application/json
          </span>
        </div>

        <button
          onClick={handleCopy}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            background: copied ? "rgba(16, 185, 129, 0.2)" : "rgba(255, 255, 255, 0.08)",
            border: copied ? "1px solid #10b981" : "1px solid rgba(255, 255, 255, 0.15)",
            color: copied ? "#10b981" : "#fafafa",
            padding: "4px 10px",
            borderRadius: "var(--mono-radius-sm)",
            cursor: "pointer",
            fontSize: "11px",
            fontWeight: 500,
            transition: "all 0.2s ease",
          }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? "Copied!" : "Copy JSON"}</span>
        </button>
      </div>

      {/* Formatted Syntax Body */}
      <pre
        style={{
          margin: 0,
          padding: "16px 18px",
          overflow: "auto",
          maxHeight: maxHeight,
          lineHeight: 1.6,
          background: "#09090b",
          color: "#e4e4e7",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: "12px",
        }}
      >
        <code>{highlightedTokens}</code>
      </pre>
    </div>
  );
};

export default JsonSyntaxTree;

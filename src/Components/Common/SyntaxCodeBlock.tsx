import React, { useState } from "react";
import { Copy, Check, Terminal } from "lucide-react";

interface SyntaxCodeBlockProps {
  businessId: string;
  position: "right" | "left";
  color: string;
  origin: string;
}

export const SyntaxCodeBlock: React.FC<SyntaxCodeBlockProps> = ({
  businessId,
  position,
  color,
  origin,
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  const rawSnippet = `<!-- LeadGen AI Conversational Widget -->
<script
  src="${origin}/widget.js"
  data-business-id="${businessId}"
  data-position="${position}"
  data-color="${color}"
  async>
</script>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(rawSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="syntax-code-box">
      {/* Code Bar Header */}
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
          <Terminal size={14} color="#a1a1aa" />
          <span style={{ fontSize: "11px", fontWeight: 600, color: "#e4e4e7", letterSpacing: "0.5px" }}>
            WIDGET EMBED SNIPPET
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
            HTML / JS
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
            padding: "5px 10px",
            borderRadius: "var(--mono-radius-sm)",
            cursor: "pointer",
            fontSize: "11px",
            fontWeight: 500,
            transition: "all 0.2s ease",
          }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? "Copied!" : "Copy Code"}</span>
        </button>
      </div>

      {/* Syntax Highlighted Body */}
      <pre
        style={{
          margin: 0,
          padding: "16px 18px",
          overflowX: "auto",
          lineHeight: 1.6,
          background: "#09090b",
        }}
      >
        <code>
          <span className="syntax-comment">&lt;!-- LeadGen AI Conversational Widget --&gt;</span>
          {"\n"}
          <span className="syntax-punctuation">&lt;</span>
          <span className="syntax-tag">script</span>
          {"\n  "}
          <span className="syntax-attr">src</span>
          <span className="syntax-punctuation">=</span>
          <span className="syntax-string">"{origin}/widget.js"</span>
          {"\n  "}
          <span className="syntax-attr">data-business-id</span>
          <span className="syntax-punctuation">=</span>
          <span className="syntax-string">"{businessId}"</span>
          {"\n  "}
          <span className="syntax-attr">data-position</span>
          <span className="syntax-punctuation">=</span>
          <span className="syntax-string">"{position}"</span>
          {"\n  "}
          <span className="syntax-attr">data-color</span>
          <span className="syntax-punctuation">=</span>
          <span className="syntax-string">"{color}"</span>
          {"\n  "}
          <span className="syntax-attr">async</span>
          <span className="syntax-punctuation">&gt;</span>
          {"\n"}
          <span className="syntax-punctuation">&lt;/</span>
          <span className="syntax-tag">script</span>
          <span className="syntax-punctuation">&gt;</span>
        </code>
      </pre>
    </div>
  );
};

export default SyntaxCodeBlock;

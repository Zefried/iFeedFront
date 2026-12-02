import React, { useState } from 'react';
import { Volume2, Square, RefreshCw, Copy, Check } from 'lucide-react';
import type { PlaygroundMessage } from './usePlaygroundChat';

interface Props {
  message: PlaygroundMessage;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  showTelemetry: boolean;
  onPlayAudio: (id: string, text: string) => void;
}

export const PlaygroundMessageBubble: React.FC<Props> = ({
  message,
  isPlaying,
  isLoadingAudio,
  showTelemetry,
  onPlayAudio,
}) => {
  const isAssistant = message.role === 'assistant';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!message.content) return;
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={`pg-msg-wrap ${isAssistant ? 'pg-msg-assistant' : 'pg-msg-user'}`}>
      <div className="pg-bubble">
        {isAssistant && message.isStreaming && !message.content ? (
          <span className="pg-thinking">
            Just a sec
            <span className="pg-dots">
              <i />
              <i />
              <i />
            </span>
          </span>
        ) : (
          <>
            {message.content}
            {message.isStreaming && <span className="pg-cursor" />}
          </>
        )}
      </div>

      {isAssistant && !message.isStreaming && (
        <div className="pg-msg-footer">
          <button
            onClick={handleCopy}
            disabled={!message.content.trim()}
            className="pg-btn-audio"
            title="Copy response"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={() => onPlayAudio(message.id, message.content)}
            disabled={isLoadingAudio || !message.content.trim()}
            className={`pg-btn-audio ${isPlaying ? 'playing' : ''}`}
            title="Listen (No autoplay)"
          >
            {isLoadingAudio ? (
              <>
                <RefreshCw size={12} className="spin" />
                <span>Voice...</span>
              </>
            ) : isPlaying ? (
              <>
                <Square size={12} />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Volume2 size={12} />
                <span>Listen</span>
              </>
            )}
          </button>

          {showTelemetry && (
            <div className="pg-telemetry-tags">
              {message.pis && (
                <span className="pg-tag pg-tag-pis">
                  PIS C{message.pis.confusion}·S{message.pis.skepticism}·F{message.pis.frustration}·P{message.pis.perceptiveness}
                </span>
              )}
              {message.cbf && (
                <span className="pg-tag pg-tag-cbf">
                  CBF A{message.cbf.assertiveness}·D{message.cbf.dominance}
                </span>
              )}
              {message.latencyMs !== undefined && (
                <span className="pg-tag">{message.latencyMs}ms</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

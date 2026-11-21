import React from 'react';
import { Volume2, Square, RefreshCw } from 'lucide-react';
import type { PlaygroundMessage } from './usePlaygroundChat';

interface Props {
  message: PlaygroundMessage;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  onPlayAudio: (id: string, text: string) => void;
}

export const PlaygroundMessageBubble: React.FC<Props> = ({
  message,
  isPlaying,
  isLoadingAudio,
  onPlayAudio,
}) => {
  const isAssistant = message.role === 'assistant';

  return (
    <div className={`pg-msg-wrap ${isAssistant ? 'pg-msg-assistant' : 'pg-msg-user'}`}>
      <div className="pg-bubble">
        {message.content}
        {message.isStreaming && <span className="pg-cursor" />}
      </div>

      {isAssistant && !message.isStreaming && (
        <div className="pg-msg-footer">
          <div className="pg-telemetry-tags">
            {message.pis && (
              <span className="pg-tag pg-tag-pis" title="Probabilistic Inference System Scores">
                PIS: C{message.pis.confusion} · S{message.pis.skepticism} · F{message.pis.frustration} · P{message.pis.perceptiveness}
              </span>
            )}
            {message.cbf && (
              <span className="pg-tag pg-tag-cbf" title="Cybernetic Behavioral Framework Posture">
                CBF: A{message.cbf.assertiveness} · D{message.cbf.dominance}
              </span>
            )}
            {message.latencyMs !== undefined && (
              <span className="pg-tag" title="Total Roundtrip Latency">
                {message.latencyMs}ms
              </span>
            )}
          </div>

          {/* On-Demand Audio Voice Play Button (Strictly Manual Click) */}
          <button
            onClick={() => onPlayAudio(message.id, message.content)}
            disabled={isLoadingAudio || !message.content.trim()}
            className={`pg-btn-audio ${isPlaying ? 'playing' : ''}`}
            title="Click to synthesize and listen (No autoplay)"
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
        </div>
      )}
    </div>
  );
};

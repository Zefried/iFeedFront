import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Sliders, MessageSquare, Bot } from 'lucide-react';
import { usePlaygroundChat } from './usePlaygroundChat';
import { PlaygroundMessageBubble } from './PlaygroundMessageBubble';

interface Props {
  groundedContext: string;
  setGroundedContext: (ctx: string) => void;
  showContextDrawer: boolean;
  setShowContextDrawer: (show: boolean | ((prev: boolean) => boolean)) => void;
}

export const PlaygroundChat: React.FC<Props> = ({
  groundedContext,
  setGroundedContext,
  showContextDrawer,
  setShowContextDrawer,
}) => {
  const [input, setInput] = useState<string>('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const {
    messages,
    isStreaming,
    activeAudioId,
    audioLoadingId,
    sendMessage,
    playAudio,
    clearMessages,
  } = usePlaygroundChat();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    sendMessage(input, groundedContext);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="pg-container">
      {/* Playground Header */}
      <div className="pg-header">
        <div className="pg-header-left">
          <span className="pg-title">
            <Bot size={18} style={{ color: '#3b82f6' }} />
            AI & Voice Live Playground
          </span>
          <span className="pg-badge pg-badge-live">SSE Streaming</span>
          <span className="pg-badge pg-badge-model">Groq (Classify) + Gemini (Paid Synthesis)</span>
        </div>

        <div className="pg-header-actions">
          <button
            onClick={() => setShowContextDrawer((prev: boolean) => !prev)}
            className="pg-btn-secondary"
            title="Toggle Grounded Article Context Simulator"
          >
            <Sliders size={13} />
            <span>{showContextDrawer ? 'Hide Context' : 'Article Context'}</span>
          </button>

          <button onClick={clearMessages} className="pg-btn-secondary" title="Clear Session & History">
            <Trash2 size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Grounded Context Simulator Drawer */}
      {showContextDrawer && (
        <div className="pg-context-drawer">
          <label className="pg-context-label">
            Simulated 300-Word News Article Context (Preloaded Grounding):
          </label>
          <textarea
            value={groundedContext}
            onChange={(e) => setGroundedContext(e.target.value)}
            placeholder="Paste raw article text to test grounded synthesis and POV debate..."
            className="pg-context-textarea"
          />
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="pg-messages-area" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="pg-empty-state">
            <div className="pg-empty-icon">
              <MessageSquare size={20} />
            </div>
            <p style={{ fontWeight: 500, color: '#94a3b8' }}>Playground is ready</p>
            <p style={{ fontSize: '0.8rem' }}>
              Send any query to test real-time PIS/CBF psychological steering, word-by-word streaming, and on-demand voice playback.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <PlaygroundMessageBubble
              key={m.id}
              message={m}
              isPlaying={activeAudioId === m.id}
              isLoadingAudio={audioLoadingId === m.id}
              onPlayAudio={playAudio}
            />
          ))
        )}
      </div>

      {/* Bottom Input Area */}
      <div className="pg-input-bar">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question or test user tone (frustrated, skeptical, confused)... [Enter to send]"
          rows={1}
          className="pg-input"
          disabled={isStreaming}
        />
        <button onClick={handleSend} disabled={!input.trim() || isStreaming} className="pg-btn-send">
          <Send size={15} />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
};

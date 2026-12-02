import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ArrowUp, Trash2, Image, FileText, X, Sliders, ArrowLeft, Activity } from 'lucide-react';
import { usePlaygroundChat } from './usePlaygroundChat';
import { PlaygroundMessageBubble } from './PlaygroundMessageBubble';
import { BottomSheet } from '../../../../Components/Material';

interface Props {
  groundedContext: string;
  setGroundedContext: (ctx: string) => void;
  showContextDrawer: boolean;
  setShowContextDrawer: (show: boolean | ((prev: boolean) => boolean)) => void;
}

interface AttachedFile {
  name: string;
  type: 'image' | 'doc';
}

export const PlaygroundChat: React.FC<Props> = ({
  groundedContext,
  setGroundedContext,
}) => {
  const navigate = useNavigate();
  const [input, setInput] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);
  const [showTelemetry, setShowTelemetry] = useState<boolean>(false);
  const [attachment, setAttachment] = useState<AttachedFile | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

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
    if ((!input.trim() && !attachment) || isStreaming) return;
    const prefix = attachment ? `[Attached ${attachment.type}: ${attachment.name}]\n` : '';
    sendMessage(`${prefix}${input.trim()}`, groundedContext);
    setInput('');
    setAttachment(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'doc') => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachment({ name: file.name, type });
    }
    setUploadOpen(false);
    e.target.value = '';
  };

  return (
    <div className="pg-container">
      {/* Minimal ChatGPT/Gemini Style Top Bar */}
      <header className="pg-header">
        <div className="pg-header-left">
          <span className="pg-title">POV AI</span>
        </div>

        {/* Minimalist Two-Line Menu Trigger */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="pg-menu-btn"
          aria-label="Open Chat Menu"
        >
          <svg width="22" height="14" viewBox="0 0 22 14" fill="none">
            <line x1="2" y1="3" x2="20" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="8" y1="11" x2="20" y2="11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {/* Messages Area */}
      <div className="pg-messages-area" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="pg-empty-state">
            <h2 className="pg-empty-heading">What's on your mind?</h2>
            <div className="pg-quick-chips">
              <button type="button" className="pg-chip" onClick={() => sendMessage('What is India’s benchmark repo rate?', groundedContext)}>
                RBI Repo Rate
              </button>
              <button type="button" className="pg-chip" onClick={() => sendMessage('Explain inflation simply, I am confused', groundedContext)}>
                Explain Inflation
              </button>
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <PlaygroundMessageBubble
              key={m.id}
              message={m}
              isPlaying={activeAudioId === m.id}
              isLoadingAudio={audioLoadingId === m.id}
              showTelemetry={showTelemetry}
              onPlayAudio={playAudio}
            />
          ))
        )}
      </div>

      {/* Bottom Floating Pill Input Bar */}
      <div className="pg-input-wrap">
        {attachment && (
          <div className="pg-attachment-pill">
            {attachment.type === 'image' ? <Image size={13} /> : <FileText size={13} />}
            <span>{attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment">
              <X size={13} />
            </button>
          </div>
        )}

        <div className="pg-input-bar">
          {/* Left Corner: + Upload Trigger */}
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="pg-btn-plus"
            aria-label="Attach image or document"
            disabled={isStreaming}
          >
            <Plus size={20} />
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            rows={1}
            className="pg-input"
            disabled={isStreaming}
          />

          {/* Right Corner: Send Button */}
          <button
            type="button"
            onClick={handleSend}
            disabled={(!input.trim() && !attachment) || isStreaming}
            className="pg-btn-send"
            aria-label="Send message"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => handleFileSelect(e, 'image')}
      />
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.txt,.md,.doc,.docx"
        hidden
        onChange={(e) => handleFileSelect(e, 'doc')}
      />

      {/* + Attachment BottomSheet */}
      <BottomSheet open={uploadOpen} onClose={() => setUploadOpen(false)} title="Attach to Chat">
        <div className="pg-sheet-actions">
          <button type="button" className="pg-sheet-item" onClick={() => imageInputRef.current?.click()}>
            <Image size={18} />
            <span>Upload Image</span>
          </button>
          <button type="button" className="pg-sheet-item" onClick={() => docInputRef.current?.click()}>
            <FileText size={18} />
            <span>Upload Document</span>
          </button>
        </div>
      </BottomSheet>

      {/* Top-Right Menu BottomSheet */}
      <BottomSheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Playground Options">
        <div className="pg-sheet-actions">
          <button type="button" className="pg-sheet-item" onClick={() => { clearMessages(); setMenuOpen(false); }}>
            <Trash2 size={17} />
            <span>New Chat (Reset)</span>
          </button>

          <button type="button" className="pg-sheet-item" onClick={() => setShowTelemetry((v) => !v)}>
            <Activity size={17} />
            <span>PIS / CBF Telemetry: {showTelemetry ? 'ON' : 'OFF'}</span>
          </button>

          <div className="pg-sheet-context">
            <label className="pg-context-label">
              <Sliders size={13} style={{ display: 'inline', marginRight: 6 }} />
              300-Word Grounded Context
            </label>
            <textarea
              value={groundedContext}
              onChange={(e) => setGroundedContext(e.target.value)}
              placeholder="Paste article context..."
              className="pg-context-textarea"
            />
          </div>

          <button type="button" className="pg-sheet-item" onClick={() => { setMenuOpen(false); navigate('/dashboard'); }}>
            <ArrowLeft size={17} />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};

import { useState, useRef, useCallback } from 'react';
import api from '../../../../api/axios';

export interface PlaygroundMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
  pis?: { confusion: number; skepticism: number; frustration: number; perceptiveness: number };
  cbf?: { authoritativeness: number; persuasiveness: number; assertiveness: number; dominance: number; confrontational_behaviour: number };
  responseMix?: string[];
  latencyMs?: number;
  audioBase64?: string;
}

export function usePlaygroundChat() {
  const [messages, setMessages] = useState<PlaygroundMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [audioLoadingId, setAudioLoadingId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `pg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const clearMessages = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    setActiveAudioId(null);
    setMessages([]);
    setSessionId(`pg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  }, []);

  const sendMessage = useCallback(async (content: string, groundedContext?: string) => {
    if (!content.trim() || isStreaming) return;

    const userMsgId = `usr_${Date.now()}`;
    const botMsgId = `bot_${Date.now()}`;

    const userMsg: PlaygroundMessage = {
      id: userMsgId,
      role: 'user',
      content: content.trim(),
    };

    const initialBotMsg: PlaygroundMessage = {
      id: botMsgId,
      role: 'assistant',
      content: '',
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, initialBotMsg]);
    setIsStreaming(true);

    abortControllerRef.current = new AbortController();

    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      const streamUrl = `${apiBase}/api/v1/ai/chat/stream`;

      const response = await fetch(streamUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content.trim(),
          sessionId,
          groundedContext: groundedContext?.trim() || undefined,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.body) {
        throw new Error('ReadableStream not supported by browser/gateway');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const jsonStr = trimmed.slice(6).trim();

          try {
            const event = JSON.parse(jsonStr);

            if (event.type === 'meta') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botMsgId
                    ? { ...m, pis: event.pis, cbf: event.cbf, responseMix: event.responseMix }
                    : m
                )
              );
            } else if (event.type === 'token') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botMsgId ? { ...m, content: m.content + event.content } : m
                )
              );
            } else if (event.type === 'done') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botMsgId
                    ? { ...m, isStreaming: false, latencyMs: event.latencyMs }
                    : m
                )
              );
            }
          } catch {
            // ignore partial json
          }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? { ...m, content: m.content || 'Error: Stream disconnected.', isStreaming: false }
              : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [sessionId, isStreaming]);

  const playAudio = useCallback(async (messageId: string, text: string) => {
    // If clicking already playing message, pause and clear
    if (activeAudioId === messageId && currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
      setActiveAudioId(null);
      return;
    }

    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }

    const targetMsg = messages.find((m) => m.id === messageId);
    let base64 = targetMsg?.audioBase64;

    if (!base64) {
      try {
        setAudioLoadingId(messageId);
        const res = await api.post('/v1/ai/voice/tts', { text });
        if (res.data?.success && res.data?.data?.audioBase64) {
          base64 = res.data.data.audioBase64;
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, audioBase64: base64 } : m))
          );
        } else {
          return;
        }
      } catch (err) {
        console.error('Audio synthesis failed:', err);
        return;
      } finally {
        setAudioLoadingId(null);
      }
    }

    if (base64) {
      const audio = new Audio(`data:audio/mp3;base64,${base64}`);
      currentAudioRef.current = audio;
      setActiveAudioId(messageId);

      audio.onended = () => {
        setActiveAudioId(null);
        currentAudioRef.current = null;
      };

      audio.onerror = () => {
        setActiveAudioId(null);
        currentAudioRef.current = null;
      };

      audio.play().catch(console.error);
    }
  }, [activeAudioId, messages]);

  return {
    messages,
    isStreaming,
    sessionId,
    activeAudioId,
    audioLoadingId,
    sendMessage,
    playAudio,
    clearMessages,
  };
}

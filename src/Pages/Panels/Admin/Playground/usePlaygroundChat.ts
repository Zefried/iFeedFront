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
  const audioCancelRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const stopAudio = useCallback(() => {
    audioCancelRef.current = true;
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    setActiveAudioId(null);
    setAudioLoadingId(null);
  }, []);

  const clearMessages = useCallback(() => {
    stopAudio();
    setMessages([]);
    setSessionId(`pg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  }, [stopAudio]);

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
      const wordQueue: string[] = [];
      let streamDone = false;
      let finalLatency: number | undefined;

      const drainTimer = window.setInterval(() => {
        if (wordQueue.length > 0) {
          const nextWord = wordQueue.shift()!;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId ? { ...m, content: m.content + nextWord } : m
            )
          );
        } else if (streamDone) {
          window.clearInterval(drainTimer);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? { ...m, isStreaming: false, latencyMs: finalLatency }
                : m
            )
          );
        }
      }, 18);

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
            } else if (event.type === 'token' && event.content) {
              const words = event.content.split(/(\s+)/).filter(Boolean);
              wordQueue.push(...words);
            } else if (event.type === 'done') {
              finalLatency = event.latencyMs;
              streamDone = true;
            }
          } catch {
            // ignore partial json
          }
        }
      }
      streamDone = true;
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

  const playSingleBase64 = useCallback((b64: string, messageId: string): Promise<void> => {
    return new Promise((resolve) => {
      const mime = b64.startsWith('UklGR') ? 'audio/wav' : 'audio/mp3';
      const audio = new Audio(`data:${mime};base64,${b64}`);
      currentAudioRef.current = audio;
      setActiveAudioId(messageId);

      const done = () => resolve();
      audio.onended = done;
      audio.onpause = done;
      audio.onerror = done;
      audio.play().catch(done);
    });
  }, []);

  const playAudio = useCallback(async (messageId: string, text: string) => {
    if (activeAudioId === messageId) {
      stopAudio();
      return;
    }

    stopAudio();
    audioCancelRef.current = false;

    const targetMsg = messages.find((m) => m.id === messageId);
    if (targetMsg?.audioBase64) {
      await playSingleBase64(targetMsg.audioBase64, messageId);
      stopAudio();
      return;
    }

    const chunks = text.trim().match(/\S+(?:\s+\S+){0,26}/g) || [text];
    const getAudio = (t: string) =>
      api.post('/v1/ai/voice/tts', { text: t })
        .then((r) => (r.data?.success ? (r.data.data?.audioBase64 as string) : undefined))
        .catch(() => undefined);

    setAudioLoadingId(messageId);
    let nextAudio = getAudio(chunks[0]);

    for (let i = 0; i < chunks.length; i++) {
      const b64 = await nextAudio;
      if (i === 0) setAudioLoadingId(null);
      if (!b64 || audioCancelRef.current) break;

      if (i + 1 < chunks.length) nextAudio = getAudio(chunks[i + 1]);
      await playSingleBase64(b64, messageId);
    }

    stopAudio();
  }, [activeAudioId, messages, playSingleBase64, stopAudio]);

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

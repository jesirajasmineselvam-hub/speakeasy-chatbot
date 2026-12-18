import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { PracticeView } from './components/PracticeView';
import { TopicsView } from './components/TopicsView';
import { WordbookView } from './components/WordbookView';
import { getDefaultGreeting } from './data/topics';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useVoiceRecorder } from './hooks/useVoiceRecorder';
import { requestChatReply } from './lib/api';
import {
  createId,
  loadActiveSessionId,
  loadSavedWords,
  loadSessions,
  loadSettings,
  saveActiveSessionId,
  saveSavedWords,
  saveSessions,
  saveSettings,
} from './lib/storage';
import type {
  AppSettings,
  ChatMessage,
  ChatSession,
  EnglishLevel,
  NavView,
  SavedWord,
  TopicItem,
  VocabWord,
} from './types';

function createBlankSession(level: EnglishLevel): ChatSession {
  const now = new Date().toISOString();
  const greeting = getDefaultGreeting(level);
  return {
    id: createId('chat'),
    title: 'Everyday conversation',
    level,
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: createId('msg'),
        role: 'assistant',
        text: greeting.text,
        replyHints: greeting.hints,
        createdAt: now,
      },
    ],
  };
}

function countTurnsSinceLastVocab(messages: ChatMessage[]): number {
  let userTurns = 0;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role === 'assistant' && msg.vocab) {
      break;
    }
    if (msg.role === 'user') {
      userTurns += 1;
    }
  }
  return userTurns;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const loaded = loadSessions();
    if (loaded.length > 0) return loaded;
    return [createBlankSession(loadSettings().level)];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    const loaded = loadSessions();
    const storedId = loadActiveSessionId();
    if (storedId && loaded.some((s) => s.id === storedId)) {
      return storedId;
    }
    if (loaded.length > 0) return loaded[0].id;
    return '';
  });

  const [savedWords, setSavedWords] = useState<SavedWord[]>(() => loadSavedWords());
  const [activeView, setActiveView] = useState<NavView>('practice');
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isOpeningTopic, setIsOpeningTopic] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [failedSessionId, setFailedSessionId] = useState<string | null>(null);

  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const activeRequestRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelInFlight = useCallback(() => {
    activeRequestRef.current += 1;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStreamingText('');
  }, []);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const activeSession = useMemo(() => {
    const found = sessions.find((s) => s.id === activeSessionId);
    return found || sessions[0];
  }, [activeSessionId, sessions]);

  useEffect(() => {
    if (activeSession && activeSession.id !== activeSessionId) {
      setActiveSessionId(activeSession.id);
    }
  }, [activeSession, activeSessionId]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    if (activeSession?.id) {
      saveActiveSessionId(activeSession.id);
    }
  }, [activeSession?.id]);

  useEffect(() => {
    saveSavedWords(savedWords);
  }, [savedWords]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const audio = useAudioPlayer(settings.pace, settings.voice);

  const handleTranscript = useCallback((text: string) => {
    setDraft((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${text}` : text;
    });
  }, []);

  const recorder = useVoiceRecorder(handleTranscript);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectLevel = useCallback(
    (level: EnglishLevel) => {
      setSettings((prev) => ({ ...prev, level, levelSelected: true }));
      if (!activeSession) return;
      const targetId = activeSession.id;

      setSessions((prev) =>
        prev.map((session) => {
          if (session.id !== targetId) return session;
          const hasUserMsg = session.messages.some((m) => m.role === 'user');
          if (!hasUserMsg && !session.topicId && !session.practiceWord && session.messages.length === 1) {
            const greeting = getDefaultGreeting(level);
            return {
              ...session,
              level,
              messages: [
                {
                  ...session.messages[0],
                  text: greeting.text,
                  replyHints: greeting.hints,
                },
              ],
            };
          }
          return { ...session, level };
        }),
      );
    },
    [activeSession],
  );

  const handleNewChat = useCallback(() => {
    audio.stop();
    setChatError(null);
    setFailedSessionId(null);
    setDraft('');
    setIsSending(false);
    setIsOpeningTopic(false);
    cancelInFlight();

    const current = sessionsRef.current.find((s) => s.id === activeSession?.id);
    const isAlreadyFreshBlank =
      current &&
      !current.topicId &&
      !current.practiceWord &&
      !current.messages.some((m) => m.role === 'user');

    if (isAlreadyFreshBlank) {
      setActiveView('practice');
      return;
    }

    const fresh = createBlankSession(settings.level);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setActiveView('practice');
  }, [activeSession?.id, audio, cancelInFlight, settings.level]);

  const handleStartTopic = useCallback(
    (topic: TopicItem) => {
      audio.stop();
      setChatError(null);
      setFailedSessionId(null);
      setDraft('');
      setIsSending(false);
      setIsOpeningTopic(false);
      cancelInFlight();

      const now = new Date().toISOString();
      const opener = topic.openers[settings.level];
      const nextSession: ChatSession = {
        id: createId('chat'),
        title: topic.title,
        level: settings.level,
        topicId: topic.id,
        createdAt: now,
        updatedAt: now,
        messages: [
          {
            id: createId('msg'),
            role: 'assistant',
            text: opener.text,
            replyHints: opener.hints,
            createdAt: now,
          },
        ],
      };

      setSessions((prev) => [nextSession, ...prev]);
      setActiveSessionId(nextSession.id);
      setActiveView('practice');
    },
    [audio, cancelInFlight, settings.level],
  );

  const openGeneratedSession = useCallback(
    async (options: { title: string; practiceWord?: string }) => {
      audio.stop();
      setChatError(null);
      setFailedSessionId(null);
      setDraft('');
      setIsSending(false);

      cancelInFlight();
      const reqId = activeRequestRef.current;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const now = new Date().toISOString();
      const nextSession: ChatSession = {
        id: createId('chat'),
        title: options.title,
        level: settings.level,
        topicId: 'custom',
        practiceWord: options.practiceWord,
        createdAt: now,
        updatedAt: now,
        messages: [],
      };

      setSessions((prev) => [nextSession, ...prev]);
      setActiveSessionId(nextSession.id);
      setActiveView('practice');
      setIsOpeningTopic(true);

      try {
        const result = await requestChatReply(
          {
            mode: 'open',
            level: settings.level,
            messages: [],
            topicTitle: options.title,
            practiceWord: options.practiceWord,
          },
          {
            signal: controller.signal,
            onDelta: (chunk) => {
              if (activeRequestRef.current === reqId) {
                setStreamingText((prev) => prev + chunk);
              }
            },
          },
        );

        if (activeRequestRef.current !== reqId) return;

        const msgTime = new Date().toISOString();
        const assistantMessage: ChatMessage = {
          id: createId('msg'),
          role: 'assistant',
          text: result.reply,
          replyHints: result.replyHints,
          createdAt: msgTime,
        };

        setStreamingText('');
        setSessions((prev) =>
          prev.map((s) =>
            s.id === nextSession.id
              ? {
                  ...s,
                  title: options.practiceWord
                    ? `Practice: ${options.practiceWord}`
                    : result.suggestedTitle || options.title,
                  updatedAt: msgTime,
                  messages: [assistantMessage],
                }
              : s,
          ),
        );
      } catch (err) {
        if (activeRequestRef.current !== reqId) return;
        setStreamingText('');
        setChatError(
          err instanceof Error
            ? err.message
            : 'Could not start that conversation right now. Please try again.',
        );
        setFailedSessionId(null);
      } finally {
        if (activeRequestRef.current === reqId) {
          abortControllerRef.current = null;
          setIsOpeningTopic(false);
        }
      }
    },
    [audio, cancelInFlight, settings.level],
  );

  const handleStartCustomTopic = useCallback(
    (title: string) => {
      void openGeneratedSession({ title });
    },
    [openGeneratedSession],
  );

  const handlePracticeWord = useCallback(
    (word: SavedWord) => {
      void openGeneratedSession({
        title: `Practice: ${word.word}`,
        practiceWord: word.word,
      });
    },
    [openGeneratedSession],
  );

  const fetchAssistantReply = useCallback(
    async (sessionSnapshot: ChatSession) => {
      cancelInFlight();
      const reqId = activeRequestRef.current;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsSending(true);
      setChatError(null);
      setFailedSessionId(null);

      try {
        const usedWords = sessionSnapshot.messages
          .map((m) => m.vocab?.word)
          .filter((w): w is string => Boolean(w));

        const result = await requestChatReply(
          {
            mode: 'reply',
            level: sessionSnapshot.level,
            messages: sessionSnapshot.messages.map((m) => ({
              role: m.role,
              text: m.text,
            })),
            topicTitle: sessionSnapshot.topicId ? sessionSnapshot.title : undefined,
            practiceWord: sessionSnapshot.practiceWord,
            turnsSinceLastVocab: countTurnsSinceLastVocab(sessionSnapshot.messages),
            usedWords,
          },
          {
            signal: controller.signal,
            onDelta: (chunk) => {
              if (activeRequestRef.current === reqId) {
                setStreamingText((prev) => prev + chunk);
              }
            },
          },
        );

        if (activeRequestRef.current !== reqId) return;

        const replyTime = new Date().toISOString();
        const assistantMessage: ChatMessage = {
          id: createId('msg'),
          role: 'assistant',
          text: result.reply,
          vocab: result.vocab,
          tip: result.tip,
          replyHints: result.replyHints,
          createdAt: replyTime,
        };

        setStreamingText('');
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionSnapshot.id) return s;
            const shouldRename =
              !s.topicId &&
              !s.practiceWord &&
              s.title === 'Everyday conversation' &&
              Boolean(result.suggestedTitle);
            return {
              ...s,
              title: shouldRename ? result.suggestedTitle : s.title,
              updatedAt: replyTime,
              messages: [...s.messages, assistantMessage],
            };
          }),
        );
      } catch (err) {
        if (activeRequestRef.current !== reqId) return;
        setStreamingText('');
        setChatError(
          err instanceof Error
            ? err.message
            : 'Could not reach SpeakEasy right now. Please try again.',
        );
        setFailedSessionId(sessionSnapshot.id);
      } finally {
        if (activeRequestRef.current === reqId) {
          abortControllerRef.current = null;
          setIsSending(false);
        }
      }
    },
    [cancelInFlight],
  );

  const handleSendMessage = useCallback(
    (text: string) => {
      if (!activeSession || isSending || isOpeningTopic) return;
      audio.stop();
      setDraft('');

      const now = new Date().toISOString();
      const userMessage: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        text,
        createdAt: now,
      };

      const updatedSession: ChatSession = {
        ...activeSession,
        updatedAt: now,
        messages: [...activeSession.messages, userMessage],
      };

      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? updatedSession : s)),
      );
      void fetchAssistantReply(updatedSession);
    },
    [activeSession, audio, fetchAssistantReply, isOpeningTopic, isSending],
  );

  const handleRetryLast = useCallback(() => {
    if (!activeSession || isSending || failedSessionId !== activeSession.id) return;
    if (activeSession.messages[activeSession.messages.length - 1]?.role !== 'user') return;
    void fetchAssistantReply(activeSession);
  }, [activeSession, failedSessionId, fetchAssistantReply, isSending]);

  const savedWordSet = useMemo(
    () => new Set(savedWords.map((w) => w.word.toLowerCase())),
    [savedWords],
  );

  const isWordSaved = useCallback(
    (word: string) => savedWordSet.has(word.toLowerCase()),
    [savedWordSet],
  );

  const handleToggleSaveWord = useCallback(
    (vocab: VocabWord) => {
      const normalized = vocab.word.toLowerCase();
      setSavedWords((prev) => {
        const exists = prev.some((w) => w.word.toLowerCase() === normalized);
        if (exists) {
          return prev.filter((w) => w.word.toLowerCase() !== normalized);
        }
        const entry: SavedWord = {
          ...vocab,
          id: createId('word'),
          level: activeSession?.level || settings.level,
          savedAt: new Date().toISOString(),
          fromTopic: activeSession?.title || 'Everyday conversation',
          reviewedCount: 0,
        };
        return [entry, ...prev];
      });
    },
    [activeSession?.level, activeSession?.title, settings.level],
  );

  const handleRemoveWord = useCallback((id: string) => {
    setSavedWords((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const handleMarkReviewed = useCallback((id: string) => {
    setSavedWords((prev) =>
      prev.map((w) => (w.id === id ? { ...w, reviewedCount: w.reviewedCount + 1 } : w)),
    );
  }, []);

  const handleContinueSession = useCallback(
    (id: string) => {
      audio.stop();
      cancelInFlight();
      setIsSending(false);
      setIsOpeningTopic(false);
      setChatError(null);
      setFailedSessionId(null);
      setActiveSessionId(id);
      setActiveView('practice');
    },
    [audio, cancelInFlight],
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const remaining = prev.filter((s) => s.id !== id);
        if (remaining.length === 0) {
          const fresh = createBlankSession(settings.level);
          setActiveSessionId(fresh.id);
          return [fresh];
        }
        if (id === activeSession?.id) {
          setActiveSessionId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeSession?.id, settings.level],
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          audio.stop();
          setActiveView(view);
        }}
        onNewChat={handleNewChat}
      />

      {activeView === 'practice' && activeSession ? (
        <PracticeView
          session={activeSession}
          settings={settings}
          savedWordCount={savedWords.length}
          isSending={isSending}
          isOpeningTopic={isOpeningTopic}
          streamingText={streamingText}
          chatError={chatError}
          canRetry={
            failedSessionId === activeSession.id &&
            activeSession.messages[activeSession.messages.length - 1]?.role === 'user'
          }
          onSendMessage={handleSendMessage}
          onRetryLast={handleRetryLast}
          onDismissError={() => setChatError(null)}
          onSelectLevel={handleSelectLevel}
          onUpdateSettings={handleUpdateSettings}
          onStartTopic={handleStartTopic}
          onOpenWordbook={() => {
            audio.stop();
            setActiveView('wordbook');
          }}
          isWordSaved={isWordSaved}
          onToggleSaveWord={handleToggleSaveWord}
          audio={audio}
          recorder={recorder}
          draft={draft}
          onDraftChange={setDraft}
        />
      ) : activeView === 'topics' ? (
        <TopicsView
          level={settings.level}
          onSelectLevel={handleSelectLevel}
          onStartTopic={handleStartTopic}
          onStartCustomTopic={handleStartCustomTopic}
        />
      ) : activeView === 'wordbook' ? (
        <WordbookView
          words={savedWords}
          onRemoveWord={handleRemoveWord}
          onMarkReviewed={handleMarkReviewed}
          onPracticeWord={handlePracticeWord}
          onGoToPractice={() => setActiveView('practice')}
          audio={audio}
        />
      ) : (
        <HistoryView
          sessions={sessions}
          activeSessionId={activeSession?.id || ''}
          onContinueSession={handleContinueSession}
          onDeleteSession={handleDeleteSession}
          onStartNewChat={handleNewChat}
        />
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Lightbulb,
  Loader2,
  Mic,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { ASSETS, LEVEL_META, TOPICS, VOICE_OPTIONS } from '../data/topics';
import type {
  AppSettings,
  ChatSession,
  EnglishLevel,
  SpeakingPace,
  TopicItem,
  VocabWord,
  VoiceName,
} from '../types';
import { EditorialImage } from './EditorialImage';
import { MessageItem } from './MessageItem';

interface PracticeViewProps {
  session: ChatSession;
  settings: AppSettings;
  savedWordCount: number;
  isSending: boolean;
  isOpeningTopic: boolean;
  streamingText: string;
  chatError: string | null;
  canRetry: boolean;
  onSendMessage: (text: string) => void;
  onRetryLast: () => void;
  onDismissError: () => void;
  onSelectLevel: (level: EnglishLevel) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onStartTopic: (topic: TopicItem) => void;
  onOpenWordbook: () => void;
  isWordSaved: (word: string) => boolean;
  onToggleSaveWord: (vocab: VocabWord) => void;
  audio: {
    playingKey: string | null;
    loadingKey: string | null;
    error: string | null;
    clearError: () => void;
    play: (key: string, text: string) => void;
  };
  recorder: {
    isRecording: boolean;
    isTranscribing: boolean;
    elapsedSeconds: number;
    error: string | null;
    clearError: () => void;
    toggleRecording: () => void;
  };
  draft: string;
  onDraftChange: (value: string) => void;
}

const LEVELS: EnglishLevel[] = ['beginner', 'intermediate', 'advanced'];

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function PracticeView({
  session,
  settings,
  savedWordCount,
  isSending,
  isOpeningTopic,
  streamingText,
  chatError,
  canRetry,
  onSendMessage,
  onRetryLast,
  onDismissError,
  onSelectLevel,
  onUpdateSettings,
  onStartTopic,
  onOpenWordbook,
  isWordSaved,
  onToggleSaveWord,
  audio,
  recorder,
  draft,
  onDraftChange,
}: PracticeViewProps) {
  const [hintsOpen, setHintsOpen] = useState(false);
  const [mobileDeckOpen, setMobileDeckOpen] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const hasUserMessages = session.messages.some((m) => m.role === 'user');
  const isFreshWelcome = !hasUserMessages && !session.topicId && !session.practiceWord && !isOpeningTopic;

  const sessionVocab = useMemo(() => {
    const seen = new Set<string>();
    const list: VocabWord[] = [];
    for (const msg of session.messages) {
      if (msg.vocab) {
        const key = msg.vocab.word.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(msg.vocab);
        }
      }
    }
    return list;
  }, [session.messages]);

  const latestHints = useMemo(() => {
    for (let i = session.messages.length - 1; i >= 0; i -= 1) {
      const msg = session.messages[i];
      if (msg.role === 'assistant' && msg.replyHints && msg.replyHints.length > 0) {
        return msg.replyHints;
      }
    }
    return [];
  }, [session.messages]);

  useEffect(() => {
    setHintsOpen(false);
  }, [session.id, session.messages.length]);

  useEffect(() => {
    if (streamingText) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
    } else if (hasUserMessages || session.topicId || session.practiceWord || isSending) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [hasUserMessages, isSending, session.id, session.messages.length, session.practiceWord, session.topicId, streamingText]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  const handleSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending || isOpeningTopic || recorder.isRecording || recorder.isTranscribing) {
      return;
    }
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const applyHint = (hint: string) => {
    onDraftChange(hint);
    setHintsOpen(false);
    setMobileDeckOpen(false);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const quickTopics = TOPICS.slice(0, 3);
  const inlineNotice = chatError || recorder.error || audio.error;
  const dismissNotice = () => {
    if (chatError) onDismissError();
    if (recorder.error) recorder.clearError();
    if (audio.error) audio.clearError();
  };

  const renderDeckContent = () => (
    <div className="flex h-full flex-col overflow-y-auto px-6 py-6">
      <section>
        <h3 className="text-sm font-semibold text-slate-900">Your level</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          {LEVEL_META[session.level].band} · {LEVEL_META[session.level].shortDesc}
        </p>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 lg:hidden">
          {LEVELS.map((lvl) => {
            const active = session.level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`h-9 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {LEVEL_META[lvl].label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="my-6 border-t border-slate-200" />

      <section className="space-y-5">
        <div>
          <span className="block text-sm font-semibold text-slate-900">Listening pace</span>
          <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            {(['normal', 'slow'] as SpeakingPace[]).map((pace) => {
              const active = settings.pace === pace;
              return (
                <button
                  key={pace}
                  type="button"
                  onClick={() => onUpdateSettings({ pace })}
                  aria-pressed={active}
                  className={`h-9 rounded-md px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {pace === 'normal' ? 'Normal' : 'Slow and clear'}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-sm font-semibold text-slate-900">Tutor voice</span>
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {VOICE_OPTIONS.map((v) => {
              const active = settings.voice === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onUpdateSettings({ voice: v.id as VoiceName })}
                  aria-pressed={active}
                  className={`h-9 rounded-md px-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {VOICE_OPTIONS.find((v) => v.id === settings.voice)?.tone} tone · English (US)
          </p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-slate-900">Phrasing notes</span>
            <p className="mt-0.5 text-xs text-slate-600">
              Show gentle tips automatically when helpful.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showTips}
            onClick={() => onUpdateSettings({ showTips: !settings.showTips })}
            className={`inline-flex h-8 w-13 shrink-0 items-center rounded-full p-1 cursor-pointer transition-colors ${
              settings.showTips ? 'bg-teal-700 justify-end' : 'bg-slate-200 justify-start'
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-white shadow-xs" />
          </button>
        </div>
      </section>

      <div className="my-6 border-t border-slate-200" />

      <section>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Reply ideas</h3>
          {latestHints.length > 0 ? (
            <button
              type="button"
              onClick={() => setHintsOpen((prev) => !prev)}
              className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap cursor-pointer"
            >
              {hintsOpen ? 'Hide' : 'Show ideas'}
            </button>
          ) : null}
        </div>

        {latestHints.length === 0 ? (
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Sentence starters appear here whenever SpeakEasy asks a question.
          </p>
        ) : hintsOpen ? (
          <div className="mt-3 flex flex-col gap-2">
            {latestHints.map((hint, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => applyHint(hint)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs leading-relaxed text-slate-800 cursor-pointer hover:border-teal-600 hover:bg-teal-50/40 transition-colors"
              >
                {hint}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Not sure how to answer? Reveal a few natural ways to start.
          </p>
        )}
      </section>

      <div className="my-6 border-t border-slate-200" />

      <section className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Words in this chat
            {sessionVocab.length > 0 ? (
              <span className="ml-1.5 font-normal text-slate-500 tabular-nums">
                ({sessionVocab.length})
              </span>
            ) : null}
          </h3>
          <button
            type="button"
            onClick={() => {
              setMobileDeckOpen(false);
              onOpenWordbook();
            }}
            className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap cursor-pointer"
          >
            Wordbook{savedWordCount > 0 ? ` (${savedWordCount})` : ''}
          </button>
        </div>

        {sessionVocab.length === 0 ? (
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            As you chat, SpeakEasy will occasionally introduce a fitting word or phrase with an example.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200">
            {sessionVocab.map((item) => {
              const saved = isWordSaved(item.word);
              const key = `deck:${item.word.toLowerCase()}`;
              const isPlaying = audio.playingKey === key;
              const isLoading = audio.loadingKey === key;
              return (
                <li key={item.word} className="py-3 first:pt-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-editorial text-base font-semibold text-slate-900 truncate">
                        {item.word}
                      </p>
                      <p className="text-xs text-slate-500">
                        {[item.partOfSpeech, item.phonetic].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => audio.play(key, item.word)}
                        aria-label={`Listen to ${item.word}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                      >
                        {isLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : isPlaying ? (
                          <Square className="h-3.5 w-3.5 fill-current text-teal-700" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveWord(item)}
                        aria-label={saved ? `Remove ${item.word} from wordbook` : `Save ${item.word}`}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
                          saved
                            ? 'text-teal-700 hover:bg-teal-50'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {saved ? (
                          <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.definition}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-slate-50">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/80 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h2 className="truncate font-sans text-sm font-semibold text-slate-900">
              {session.title}
            </h2>
            <p className="text-xs text-slate-500">
              {LEVEL_META[session.level].label}
              {session.practiceWord ? ` · Practicing “${session.practiceWord}”` : ''}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              role="group"
              aria-label="English level"
              className="hidden lg:flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {LEVELS.map((lvl) => {
                const active = session.level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onSelectLevel(lvl)}
                    aria-pressed={active}
                    className={`h-8 rounded-md px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {LEVEL_META[lvl].label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setMobileDeckOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer hover:bg-slate-50 lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Options</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-3xl">
            {isFreshWelcome ? (
              <div className="space-y-8 pb-6">
                <div className="grid grid-cols-1 gap-6 overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-12 md:items-stretch">
                  <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
                    <p className="text-xs font-medium text-teal-800">
                      Everyday English conversation
                    </p>
                    <h1 className="mt-2 font-editorial text-3xl font-semibold leading-tight tracking-tight text-slate-900 text-balance sm:text-[34px]">
                      Relaxed English practice, one conversation at a time.
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                      Chat about anything on your mind, hear every reply spoken aloud, and pick up useful words naturally without pressure.
                    </p>

                    <div className="mt-5">
                      <span className="block text-xs font-medium text-slate-700">
                        Choose your level to start
                      </span>
                      <div className="mt-2 inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                        {LEVELS.map((lvl) => {
                          const active = session.level === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => onSelectLevel(lvl)}
                              aria-pressed={active}
                              className={`h-9 rounded-md px-3.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                  ? 'bg-teal-700 text-white'
                                  : 'text-slate-700 hover:text-slate-900'
                              }`}
                            >
                              {LEVEL_META[lvl].label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="aspect-16/10 w-full bg-slate-100 md:col-span-5 md:aspect-auto">
                    <EditorialImage
                      src={ASSETS.welcomeScene}
                      alt="Two ceramic coffee cups and an open notebook on a sunlit wooden cafe table"
                      className="h-full w-full object-cover"
                      fallbackLabel="SpeakEasy"
                    />
                  </div>
                </div>

                <div className="space-y-6">
                  {session.messages.map((msg) => (
                    <MessageItem
                      key={msg.id}
                      message={msg}
                      showTips={settings.showTips}
                      isWordSaved={isWordSaved}
                      onToggleSaveWord={onToggleSaveWord}
                      playingKey={audio.playingKey}
                      loadingKey={audio.loadingKey}
                      onPlayAudio={audio.play}
                    />
                  ))}
                </div>

                <div className="border-t border-slate-200 pt-6">
                  <p className="text-xs font-medium text-slate-600">Or jump into a topic</p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {quickTopics.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onStartTopic(topic)}
                        className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left cursor-pointer hover:border-teal-600 transition-colors"
                      >
                        <div>
                          <p className="text-xs text-slate-500">{topic.category}</p>
                          <p className="mt-1 text-sm font-semibold text-slate-900 group-hover:text-teal-800 transition-colors">
                            {topic.title}
                          </p>
                        </div>
                        <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                          <span>Start</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-7 pb-4">
                {isOpeningTopic && session.messages.length === 0 && !streamingText ? (
                  <div className="flex items-center gap-3 py-8 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
                    <span>Starting your conversation...</span>
                  </div>
                ) : null}

                {session.messages.map((msg) => (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    showTips={settings.showTips}
                    isWordSaved={isWordSaved}
                    onToggleSaveWord={onToggleSaveWord}
                    playingKey={audio.playingKey}
                    loadingKey={audio.loadingKey}
                    onPlayAudio={audio.play}
                  />
                ))}

                {streamingText ? (
                  <div className="animate-message-in flex items-start gap-3.5 sm:gap-4">
                    <div className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <EditorialImage
                        src={ASSETS.tutorMark}
                        alt="SpeakEasy"
                        className="h-full w-full object-cover"
                        compactFallback
                      />
                    </div>
                    <div className="min-w-0 flex-1 max-w-[65ch] whitespace-pre-wrap text-[15px] sm:text-base leading-[1.68] text-slate-800">
                      {streamingText.replace(/\*\*/g, '')}
                    </div>
                  </div>
                ) : isSending ? (
                  <div className="animate-message-in flex items-start gap-3.5 sm:gap-4">
                    <div className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <EditorialImage
                        src={ASSETS.tutorMark}
                        alt="SpeakEasy"
                        className="h-full w-full object-cover"
                        compactFallback
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
                      <span>Replying...</span>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>
        </div>

        <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-3xl">
            {inlineNotice ? (
              <div
                role="alert"
                className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
              >
                <div className="flex items-start gap-2 leading-relaxed">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  <span>{inlineNotice}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {chatError && canRetry ? (
                    <button
                      type="button"
                      onClick={onRetryLast}
                      className="inline-flex items-center gap-1 font-medium text-red-800 underline underline-offset-2 hover:text-red-950 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Try again</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={dismissNotice}
                    aria-label="Dismiss error"
                    className="text-red-700 hover:text-red-950 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}

            {latestHints.length > 0 && hintsOpen ? (
              <div className="mb-2.5 flex flex-wrap gap-2 lg:hidden">
                {latestHints.map((hint, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyHint(hint)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-800 cursor-pointer hover:border-teal-600"
                  >
                    {hint}
                  </button>
                ))}
              </div>
            ) : null}

            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 focus-within:border-teal-700 transition-colors"
            >
              <button
                type="button"
                onClick={recorder.toggleRecording}
                disabled={isSending || isOpeningTopic || recorder.isTranscribing}
                aria-label={
                  recorder.isRecording
                    ? 'Stop recording'
                    : recorder.isTranscribing
                      ? 'Transcribing voice'
                      : 'Speak your reply'
                }
                className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  recorder.isRecording
                    ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {recorder.isTranscribing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
                    <span className="hidden sm:inline">Listening...</span>
                  </>
                ) : recorder.isRecording ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span className="tabular-nums">Stop · {formatTimer(recorder.elapsedSeconds)}</span>
                  </>
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <label htmlFor="reply-input" className="sr-only">
                Write a reply in English
              </label>
              <textarea
                id="reply-input"
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(e) => onDraftChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isOpeningTopic}
                placeholder={
                  recorder.isRecording
                    ? 'Speaking now — press Stop when finished...'
                    : 'Write a reply in English...'
                }
                className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-[15px] leading-normal text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              {latestHints.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setHintsOpen((prev) => !prev)}
                  aria-label={hintsOpen ? 'Hide reply ideas' : 'Show reply ideas'}
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer transition-colors lg:hidden ${
                    hintsOpen
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}

              <button
                type="submit"
                disabled={
                  !draft.trim() ||
                  isSending ||
                  isOpeningTopic ||
                  recorder.isRecording ||
                  recorder.isTranscribing
                }
                aria-label="Send message"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-sm font-medium text-white whitespace-nowrap cursor-pointer hover:bg-teal-800 transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>

            <p className="mt-2 hidden text-xs text-slate-500 sm:block">
              Press Enter to send · Shift + Enter for a new line · Tap the microphone to speak
            </p>
          </div>
        </div>
      </section>

      <aside
        aria-label="Practice options and words"
        className="hidden w-[336px] xl:w-[368px] shrink-0 border-l border-slate-200 bg-white lg:flex lg:flex-col"
      >
        {renderDeckContent()}
      </aside>

      {mobileDeckOpen ? (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-slate-900/30 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Practice options"
        >
          <button
            type="button"
            aria-label="Close options"
            onClick={() => setMobileDeckOpen(false)}
            className="flex-1 cursor-default"
          />
          <div className="flex h-full w-full max-w-sm flex-col bg-white shadow-xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-5">
              <span className="text-sm font-semibold text-slate-900">Practice options</span>
              <button
                type="button"
                onClick={() => setMobileDeckOpen(false)}
                aria-label="Close options"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderDeckContent()}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

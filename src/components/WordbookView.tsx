import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  Loader2,
  MessageSquare,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { LEVEL_META } from '../data/topics';
import type { EnglishLevel, SavedWord } from '../types';

interface WordbookViewProps {
  words: SavedWord[];
  onRemoveWord: (id: string) => void;
  onMarkReviewed: (id: string) => void;
  onPracticeWord: (word: SavedWord) => void;
  onGoToPractice: () => void;
  audio: {
    playingKey: string | null;
    loadingKey: string | null;
    error: string | null;
    clearError: () => void;
    play: (key: string, text: string) => void;
  };
}

type LevelFilter = 'all' | EnglishLevel;
type ViewMode = 'list' | 'cards';

const FILTERS: Array<{ id: LevelFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export function WordbookView({
  words,
  onRemoveWord,
  onMarkReviewed,
  onPracticeWord,
  onGoToPractice,
  audio,
}: WordbookViewProps) {
  const [mode, setMode] = useState<ViewMode>('list');
  const [filter, setFilter] = useState<LevelFilter>('all');
  const [query, setQuery] = useState('');

  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [reviewedInRound, setReviewedInRound] = useState(0);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (filter !== 'all' && w.level !== filter) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.definition.toLowerCase().includes(q) ||
        w.example.toLowerCase().includes(q)
      );
    });
  }, [filter, query, words]);

  const startCardReview = (sourceWords: SavedWord[]) => {
    setQueueIds(sourceWords.map((w) => w.id));
    setRevealed(false);
    setReviewedInRound(0);
    setMode('cards');
  };

  const currentCard = useMemo(() => {
    if (queueIds.length === 0) return null;
    return words.find((w) => w.id === queueIds[0]) || null;
  }, [queueIds, words]);

  const handleGotIt = () => {
    if (!currentCard) return;
    onMarkReviewed(currentCard.id);
    setQueueIds((prev) => prev.slice(1));
    setReviewedInRound((prev) => prev + 1);
    setRevealed(false);
  };

  const handleReviewAgain = () => {
    if (!currentCard) return;
    setQueueIds((prev) => (prev.length > 1 ? [...prev.slice(1), prev[0]] : prev));
    setRevealed(false);
  };

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50">
      <div className="mx-auto w-full max-w-[1040px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-col gap-6 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Your wordbook
            </h1>
            <p className="mt-2 text-sm text-slate-600 tabular-nums">
              {words.length === 0
                ? 'No saved words yet'
                : `${words.length} saved ${words.length === 1 ? 'word' : 'words'} from your conversations`}
            </p>
          </div>

          {words.length > 0 ? (
            <div className="inline-flex self-start items-center gap-1 rounded-lg bg-slate-200/70 p-1 sm:self-auto">
              <button
                type="button"
                onClick={() => setMode('list')}
                aria-pressed={mode === 'list'}
                className={`h-9 rounded-md px-4 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Word list
              </button>
              <button
                type="button"
                onClick={() => startCardReview(filteredWords.length > 0 ? filteredWords : words)}
                aria-pressed={mode === 'cards'}
                className={`h-9 rounded-md px-4 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'cards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Review cards
              </button>
            </div>
          ) : null}
        </div>

        {audio.error ? (
          <div
            role="alert"
            className="mt-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
          >
            <div className="flex items-start gap-2 leading-relaxed">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{audio.error}</span>
            </div>
            <button
              type="button"
              onClick={audio.clearError}
              aria-label="Dismiss error"
              className="text-red-700 hover:text-red-950 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {words.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <BookOpen className="mx-auto h-7 w-7 text-teal-700" aria-hidden="true" />
            <h2 className="mt-4 font-editorial text-2xl font-semibold text-slate-900">
              Your notebook is open
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              When SpeakEasy introduces a new word during a chat, select Save word to keep its meaning, pronunciation, and example here.
            </p>
            <button
              type="button"
              onClick={onGoToPractice}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-medium text-white whitespace-nowrap cursor-pointer hover:bg-teal-800 transition-colors"
            >
              <span>Back to practice</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : mode === 'cards' ? (
          <div className="mx-auto mt-10 max-w-xl">
            {currentCard ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10">
                <div className="flex items-center justify-between gap-4 text-xs text-slate-500 tabular-nums">
                  <span>
                    {reviewedInRound + 1} of {reviewedInRound + queueIds.length} remaining
                  </span>
                  <span>{LEVEL_META[currentCard.level].label}</span>
                </div>

                <div className="py-10 text-center">
                  <p className="text-xs text-slate-500">
                    {[currentCard.partOfSpeech, currentCard.phonetic].filter(Boolean).join(' · ') ||
                      'Saved expression'}
                  </p>
                  <h2 className="mt-2 font-editorial text-4xl font-semibold tracking-tight text-slate-900">
                    {currentCard.word}
                  </h2>

                  <button
                    type="button"
                    onClick={() =>
                      audio.play(
                        `card:${currentCard.id}`,
                        revealed && currentCard.example
                          ? `${currentCard.word}. ${currentCard.example}`
                          : currentCard.word,
                      )
                    }
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-xs font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:border-teal-600 transition-colors"
                  >
                    {audio.loadingKey === `card:${currentCard.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : audio.playingKey === `card:${currentCard.id}` ? (
                      <Square className="h-3.5 w-3.5 fill-current text-teal-700" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {audio.playingKey === `card:${currentCard.id}` ? 'Stop' : 'Listen'}
                    </span>
                  </button>

                  {revealed ? (
                    <div className="mt-8 border-t border-slate-200 pt-6 text-left">
                      <p className="text-base leading-relaxed text-slate-900">
                        {currentCard.definition}
                      </p>
                      {currentCard.example ? (
                        <p className="mt-2 text-sm italic leading-relaxed text-slate-600">
                          “{currentCard.example}”
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {!revealed ? (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="h-11 w-full rounded-lg bg-teal-700 px-5 text-sm font-medium text-white cursor-pointer hover:bg-teal-800 transition-colors"
                  >
                    Show meaning
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleReviewAgain}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Review again</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGotIt}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white whitespace-nowrap cursor-pointer hover:bg-teal-800 transition-colors"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Got it</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
                <Check className="mx-auto h-7 w-7 text-teal-700" aria-hidden="true" />
                <h2 className="mt-4 font-editorial text-2xl font-semibold text-slate-900">
                  Review complete
                </h2>
                <p className="mt-2 text-sm text-slate-600 tabular-nums">
                  You reviewed {reviewedInRound} {reviewedInRound === 1 ? 'word' : 'words'} in this round.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startCardReview(words)}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Start again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('list')}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white whitespace-nowrap cursor-pointer hover:bg-teal-800"
                  >
                    <span>Return to word list</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="wordbook-search" className="sr-only">
                  Search saved words
                </label>
                <input
                  id="wordbook-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search words or meanings..."
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div
                role="group"
                aria-label="Filter by level"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
              >
                {FILTERS.map((item) => {
                  const active = filter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      aria-pressed={active}
                      className={`h-8 rounded-md px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredWords.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
                No saved words match that filter.
              </div>
            ) : (
              <ul className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-6">
                {filteredWords.map((item) => {
                  const key = `wb:${item.id}`;
                  const isPlaying = audio.playingKey === key;
                  const isLoading = audio.loadingKey === key;
                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-4 py-6 md:flex-row md:items-start md:justify-between"
                    >
                      <div className="min-w-0 max-w-2xl">
                        <p className="text-xs text-slate-500">
                          {[
                            item.partOfSpeech,
                            item.phonetic,
                            LEVEL_META[item.level].label,
                            item.fromTopic,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900">
                          {item.word}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-800">
                          {item.definition}
                        </p>
                        {item.example ? (
                          <p className="mt-1.5 text-sm italic leading-relaxed text-slate-600">
                            “{item.example}”
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            audio.play(
                              key,
                              item.example ? `${item.word}. ${item.example}` : item.word,
                            )
                          }
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:border-teal-600 transition-colors"
                        >
                          {isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : isPlaying ? (
                            <Square className="h-3.5 w-3.5 fill-current text-teal-700" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isPlaying ? 'Stop' : 'Listen'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onPracticeWord(item)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:border-teal-600 hover:text-teal-800 transition-colors"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Use in chat</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveWord(item.id)}
                          aria-label={`Remove ${item.word}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 cursor-pointer hover:bg-red-50 hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

import { Fragment, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Lightbulb,
  Loader2,
  Square,
  Volume2,
} from 'lucide-react';
import { ASSETS } from '../data/topics';
import type { ChatMessage, VocabWord } from '../types';
import { EditorialImage } from './EditorialImage';

interface MessageItemProps {
  message: ChatMessage;
  showTips: boolean;
  isWordSaved: (word: string) => boolean;
  onToggleSaveWord: (vocab: VocabWord) => void;
  playingKey: string | null;
  loadingKey: string | null;
  onPlayAudio: (key: string, text: string) => void;
}

function renderFormattedLine(line: string, lineIndex: number) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Fragment key={lineIndex}>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </Fragment>
  );
}

export function MessageItem({
  message,
  showTips,
  isWordSaved,
  onToggleSaveWord,
  playingKey,
  loadingKey,
  onPlayAudio,
}: MessageItemProps) {
  const [tipExpanded, setTipExpanded] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="animate-message-in flex justify-end">
        <div className="max-w-[82%] sm:max-w-[70%] rounded-2xl bg-slate-100 px-4 py-3 text-[15px] leading-relaxed text-slate-900 whitespace-pre-wrap">
          {message.text}
        </div>
      </div>
    );
  }

  const paragraphs = message.text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const msgAudioKey = `msg:${message.id}`;
  const isMsgPlaying = playingKey === msgAudioKey;
  const isMsgLoading = loadingKey === msgAudioKey;

  const vocab = message.vocab;
  const vocabSaved = vocab ? isWordSaved(vocab.word) : false;
  const vocabAudioKey = vocab ? `vocab:${message.id}:${vocab.word.toLowerCase()}` : '';
  const isVocabPlaying = vocab ? playingKey === vocabAudioKey : false;
  const isVocabLoading = vocab ? loadingKey === vocabAudioKey : false;

  const tip = message.tip;
  const shouldShowTipBody = Boolean(tip && (showTips || tipExpanded));

  return (
    <div className="animate-message-in flex items-start gap-3.5 sm:gap-4">
      <div className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        <EditorialImage
          src={ASSETS.tutorMark}
          alt="SpeakEasy"
          className="h-full w-full object-cover"
          compactFallback
        />
      </div>

      <div className="min-w-0 flex-1 max-w-[65ch]">
        <div className="space-y-3 text-[15px] sm:text-base leading-[1.68] text-slate-800">
          {paragraphs.map((para, pIdx) => {
            const lines = para.split('\n');
            return (
              <p key={pIdx}>
                {lines.map((line, lIdx) => (
                  <Fragment key={lIdx}>
                    {renderFormattedLine(line, lIdx)}
                    {lIdx < lines.length - 1 ? <br /> : null}
                  </Fragment>
                ))}
              </p>
            );
          })}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onPlayAudio(msgAudioKey, message.text)}
            aria-label={isMsgPlaying ? 'Stop listening' : 'Listen to this reply'}
            className={`inline-flex h-9 items-center gap-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              isMsgPlaying
                ? 'text-teal-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {isMsgLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : isMsgPlaying ? (
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isMsgLoading ? 'Preparing...' : isMsgPlaying ? 'Stop' : 'Listen'}</span>
          </button>

          {tip && !showTips ? (
            <button
              type="button"
              onClick={() => setTipExpanded((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-950 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tipExpanded ? 'Hide phrasing note' : 'Phrasing note available'}</span>
            </button>
          ) : null}
        </div>

        {tip && shouldShowTipBody ? (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-950">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Natural phrasing</span>
            </div>
            <p className="mt-1.5 leading-relaxed">
              {tip.original ? (
                <>
                  <span className="text-amber-900/75 line-through">{tip.original}</span>
                  <span className="mx-2 text-amber-700" aria-hidden="true">
                    →
                  </span>
                </>
              ) : null}
              <span className="font-medium text-slate-900">{tip.natural}</span>
            </p>
            {tip.reason ? (
              <p className="mt-1 text-xs leading-relaxed text-amber-900/90">{tip.reason}</p>
            ) : null}
          </div>
        ) : null}

        {vocab ? (
          <div className="mt-3.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-indigo-800">
                  <span className="font-medium">New word</span>
                  {vocab.partOfSpeech ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{vocab.partOfSpeech}</span>
                    </>
                  ) : null}
                  {vocab.phonetic ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{vocab.phonetic}</span>
                    </>
                  ) : null}
                </div>
                <p className="mt-1 font-editorial text-xl font-semibold text-slate-900">
                  {vocab.word}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onPlayAudio(
                      vocabAudioKey,
                      vocab.example ? `${vocab.word}. ${vocab.example}` : vocab.word,
                    )
                  }
                  aria-label={isVocabPlaying ? `Stop ${vocab.word}` : `Listen to ${vocab.word}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer hover:border-indigo-300 hover:text-slate-900 transition-colors"
                >
                  {isVocabLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : isVocabPlaying ? (
                    <Square className="h-3.5 w-3.5 fill-current text-teal-700" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isVocabPlaying ? 'Stop' : 'Hear'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSaveWord(vocab)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    vocabSaved
                      ? 'bg-teal-700 text-white hover:bg-teal-800'
                      : 'border border-indigo-200 bg-white text-slate-800 hover:border-teal-600 hover:text-teal-800'
                  }`}
                >
                  {vocabSaved ? (
                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{vocabSaved ? 'Saved' : 'Save word'}</span>
                </button>
              </div>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-800">{vocab.definition}</p>
            {vocab.example ? (
              <p className="mt-1.5 text-sm italic leading-relaxed text-slate-600">
                “{vocab.example}”
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

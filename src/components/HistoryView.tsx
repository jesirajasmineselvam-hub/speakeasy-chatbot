import { ArrowRight, History, Trash2 } from 'lucide-react';
import { LEVEL_META } from '../data/topics';
import { formatRelativeDate } from '../lib/storage';
import type { ChatSession } from '../types';

interface HistoryViewProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onContinueSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onStartNewChat: () => void;
}

export function HistoryView({
  sessions,
  activeSessionId,
  onContinueSession,
  onDeleteSession,
  onStartNewChat,
}: HistoryViewProps) {
  const meaningfulSessions = sessions
    .filter((s) => s.messages.some((m) => m.role === 'user') || s.id === activeSessionId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const completedCount = meaningfulSessions.filter((s) =>
    s.messages.some((m) => m.role === 'user'),
  ).length;

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50">
      <div className="mx-auto w-full max-w-[960px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="border-b border-slate-200 pb-8">
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Conversation history
          </h1>
          <p className="mt-2 text-sm text-slate-600 tabular-nums">
            {completedCount === 0
              ? 'Your saved conversations appear here on this device.'
              : `${completedCount} ${completedCount === 1 ? 'conversation' : 'conversations'} saved on this device`}
          </p>
        </div>

        {meaningfulSessions.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <History className="mx-auto h-7 w-7 text-teal-700" aria-hidden="true" />
            <h2 className="mt-4 font-editorial text-2xl font-semibold text-slate-900">
              No past chats yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Start a conversation with SpeakEasy and come back anytime to pick up right where you left off.
            </p>
            <button
              type="button"
              onClick={onStartNewChat}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-medium text-white whitespace-nowrap cursor-pointer hover:bg-teal-800 transition-colors"
            >
              <span>Start a chat</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <ul className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-6">
            {meaningfulSessions.map((session) => {
              const userTurns = session.messages.filter((m) => m.role === 'user').length;
              const vocabCount = session.messages.filter((m) => Boolean(m.vocab)).length;
              const lastMsg = session.messages[session.messages.length - 1];
              const isCurrent = session.id === activeSessionId;

              return (
                <li
                  key={session.id}
                  className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 max-w-2xl">
                    <p className="text-xs text-slate-500 tabular-nums">
                      {[
                        LEVEL_META[session.level].label,
                        userTurns === 0
                          ? 'Not started yet'
                          : `${userTurns} ${userTurns === 1 ? 'reply' : 'replies'}`,
                        vocabCount > 0 ? `${vocabCount} new ${vocabCount === 1 ? 'word' : 'words'}` : '',
                        formatRelativeDate(session.updatedAt),
                        isCurrent ? 'Open now' : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <h2 className="mt-1 font-editorial text-xl font-semibold text-slate-900 truncate">
                      {session.title}
                    </h2>
                    {lastMsg ? (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                        {lastMsg.text.replace(/\*\*/g, '')}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onContinueSession(session.id)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:border-teal-600 hover:bg-teal-50/40 hover:text-teal-900 transition-colors"
                    >
                      <span>{isCurrent ? 'Return' : 'Continue'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      aria-label={`Delete ${session.title}`}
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
    </main>
  );
}

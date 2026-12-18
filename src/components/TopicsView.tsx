import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { LEVEL_META, TOPICS } from '../data/topics';
import type { EnglishLevel, TopicItem } from '../types';
import { EditorialImage } from './EditorialImage';

interface TopicsViewProps {
  level: EnglishLevel;
  onSelectLevel: (level: EnglishLevel) => void;
  onStartTopic: (topic: TopicItem) => void;
  onStartCustomTopic: (title: string) => void;
}

const LEVELS: EnglishLevel[] = ['beginner', 'intermediate', 'advanced'];

export function TopicsView({
  level,
  onSelectLevel,
  onStartTopic,
  onStartCustomTopic,
}: TopicsViewProps) {
  const [customTopic, setCustomTopic] = useState('');

  const featuredTopics = TOPICS.slice(0, 4);
  const moreTopics = TOPICS.slice(4);

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customTopic.trim();
    if (!trimmed) return;
    setCustomTopic('');
    onStartCustomTopic(trimmed);
  };

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-col gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-slate-900 text-balance sm:text-4xl">
              Pick a topic to talk about
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every conversation opens with a question tailored to your current level, so you can jump straight in.
            </p>
          </div>

          <div
            role="group"
            aria-label="Conversation level"
            className="inline-flex self-start items-center gap-1 rounded-lg bg-slate-200/70 p-1 md:self-auto"
          >
            {LEVELS.map((lvl) => {
              const active = level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onSelectLevel(lvl)}
                  aria-pressed={active}
                  className={`h-9 rounded-md px-3.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {LEVEL_META[lvl].label}
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleCustomSubmit}
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6"
        >
          <div className="flex-1 min-w-0">
            <label htmlFor="custom-topic-input" className="block text-sm font-semibold text-slate-900">
              Have something else in mind?
            </label>
            <input
              id="custom-topic-input"
              type="text"
              maxLength={100}
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Try a job interview, learning to cook pasta, or a favorite book..."
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!customTopic.trim()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-medium text-white whitespace-nowrap cursor-pointer hover:bg-teal-800 transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed sm:mt-6"
          >
            <span>Start chat</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <section aria-labelledby="featured-topics-heading" className="mt-10">
          <h2 id="featured-topics-heading" className="font-editorial text-2xl font-semibold text-slate-900">
            Featured conversations
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {featuredTopics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => onStartTopic(topic)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left cursor-pointer hover:border-teal-600 transition-colors"
              >
                <div className="aspect-4/3 w-full overflow-hidden bg-slate-100">
                  {topic.image ? (
                    <EditorialImage
                      src={topic.image}
                      alt={topic.imageAlt || topic.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      fallbackLabel={topic.title}
                    />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-xs text-slate-500">
                      {topic.category} · {LEVEL_META[level].label}
                    </p>
                    <h3 className="mt-1.5 font-editorial text-xl font-semibold text-slate-900 group-hover:text-teal-800 transition-colors">
                      {topic.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {topic.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
                    <span>Open conversation</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="more-topics-heading" className="mt-14">
          <h2 id="more-topics-heading" className="font-editorial text-2xl font-semibold text-slate-900">
            More everyday prompts
          </h2>

          <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-2xl border-x px-6">
            {moreTopics.map((topic, index) => (
              <div
                key={topic.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 max-w-2xl">
                  <p className="text-xs text-slate-500 tabular-nums">
                    0{index + 5}. {topic.category}
                  </p>
                  <h3 className="mt-1 font-editorial text-lg font-semibold text-slate-900">
                    {topic.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {topic.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartTopic(topic)}
                  className="inline-flex h-10 shrink-0 self-start items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-800 whitespace-nowrap cursor-pointer hover:border-teal-600 hover:bg-teal-50/50 hover:text-teal-900 transition-colors sm:self-center"
                >
                  <span>Practice</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

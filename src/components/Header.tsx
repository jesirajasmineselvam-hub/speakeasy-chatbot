import { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import type { NavView } from '../types';

interface HeaderProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  onNewChat: () => void;
}

const NAV_ITEMS: Array<{ id: NavView; label: string }> = [
  { id: 'practice', label: 'Practice' },
  { id: 'topics', label: 'Topics' },
  { id: 'wordbook', label: 'Wordbook' },
  { id: 'history', label: 'History' },
];

export function Header({ activeView, onNavigate, onNewChat }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (view: NavView) => {
    setMenuOpen(false);
    onNavigate(view);
  };

  return (
    <header className="relative z-30 shrink-0 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
        <button
          type="button"
          onClick={() => handleSelect('practice')}
          className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-teal-800 transition-colors"
        >
          SpeakEasy
        </button>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[11px] lg:-bottom-[15px] h-0.5 bg-teal-700"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onNewChat();
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-teal-800 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New chat</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden cursor-pointer transition-colors"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex h-11 items-center justify-between rounded-lg px-3 text-left text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive ? <span className="text-xs text-teal-700">Current</span> : null}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}
    </header>
  );
}

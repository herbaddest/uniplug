'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Clock, X, ArrowRight } from 'lucide-react';

interface Suggestion {
  type: 'listing' | 'category';
  id: string;
  title: string;
  price?: number;
  listing_type?: string;
  slug?: string;
  icon?: string;
}

interface SearchSuggestProps {
  placeholder?: string;
  initialValue?: string;
  className?: string;
  compact?: boolean;
}

const RECENT_KEY = 'uniplug_recent_searches';

function loadRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveRecent(q: string) {
  try {
    const list = loadRecent().filter((s) => s !== q);
    list.unshift(q);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5)));
  } catch {}
}

function clearRecent() {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {}
}

// Bold matching text (match at start of any word, case-insensitive)
function highlightMatch(text: string, query: string) {
  if (!query) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <strong key={i} className="font-bold">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default function SearchSuggest({
  placeholder = 'Search goods and services',
  initialValue = '',
  className = '',
  compact = false,
}: SearchSuggestProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setRecentSearches(loadRecent());

    // Close on outside tap
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIdx(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);

    // Close on Escape
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        setActiveIdx(-1);
        inputRef.current?.blur();
      }
    }
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  // Debounced fetch with cancellation
  const fetchSuggestions = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setSuggestions(data.suggestions || []);
        setActiveIdx(-1);
      } catch {
        setSuggestions([]);
      }
    }, 250);
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    if (val.trim().length >= 2) {
      fetchSuggestions(val.trim());
      setOpen(true);
    } else {
      setSuggestions([]);
      if (val.length === 0 && recentSearches.length > 0) {
        setOpen(true);
      } else {
        setOpen(false);
      }
    }
  };

  const handleFocus = () => {
    if (query.trim().length === 0 && recentSearches.length > 0) {
      setOpen(true);
    } else if (suggestions.length > 0) {
      setOpen(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    saveRecent(q);
    setRecentSearches(loadRecent());
    setOpen(false);
    setActiveIdx(-1);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleSuggestionClick = (s: Suggestion) => {
    setOpen(false);
    setActiveIdx(-1);
    if (s.type === 'listing') {
      saveRecent(s.title);
      setRecentSearches(loadRecent());
      router.push(`/listings/${s.id}`);
    } else {
      saveRecent(s.title);
      setRecentSearches(loadRecent());
      router.push(`/search?category=${encodeURIComponent(s.slug || s.title)}`);
    }
  };

  const handleRecentClick = (q: string) => {
    setQuery(q);
    saveRecent(q);
    setRecentSearches(loadRecent());
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = suggestions;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => Math.min(prev + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      if (activeIdx >= 0 && items[activeIdx]) {
        e.preventDefault();
        handleSuggestionClick(items[activeIdx]);
      }
      // Otherwise default form submit runs full search
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="flex items-center">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            className={`${compact ? 'w-full text-xs p-2 pl-8 pr-8' : 'w-full text-sm p-2.5 pl-9 pr-8'} border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745] text-[#242B32] placeholder-stone-400`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                setOpen(false);
                inputRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </form>

      {/* Dropdown */}
      {open && (suggestions.length > 0 || recentSearches.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-[70vh] overflow-y-auto">
          {/* Recent searches (when empty query) */}
          {query.trim().length === 0 && recentSearches.length > 0 && (
            <>
              <div className="flex items-center justify-between px-3 py-2 border-b border-stone-100">
                <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
                  Recent searches
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearRecent();
                    setRecentSearches([]);
                  }}
                  className="text-[10px] text-red-500 hover:text-red-700 font-semibold"
                >
                  Clear
                </button>
              </div>
              {recentSearches.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleRecentClick(q)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-stone-700 hover:bg-stone-50 transition-colors"
                >
                  <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="truncate">{q}</span>
                  <ArrowRight className="w-3 h-3 text-stone-300 ml-auto shrink-0" />
                </button>
              ))}
            </>
          )}

          {/* Suggestions (when typing) */}
          {query.trim().length >= 2 && suggestions.length > 0 && (
            <>
              {suggestions.map((s, idx) => (
                <button
                  key={`${s.type}-${s.id}`}
                  type="button"
                  onClick={() => handleSuggestionClick(s)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors ${
                    activeIdx === idx ? 'bg-stone-50' : 'hover:bg-stone-50'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[#242B32] truncate">
                      {highlightMatch(s.title, query.trim())}
                    </p>
                    {s.type === 'category' && (
                      <p className="text-[10px] text-stone-400">Category</p>
                    )}
                  </div>
                  {s.type === 'listing' && s.price !== undefined && (
                    <span className="text-[#D97745] font-bold text-[11px] shrink-0">
                      KSh {s.price.toLocaleString()}
                    </span>
                  )}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

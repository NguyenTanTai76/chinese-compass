"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, X, BookOpen, Mic, FileText, Book, PenTool, Volume2, Headphones, Zap, Award, Map, Settings, Bot, Calendar, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildSearchIndex, searchIndex, type SearchResult } from "@/lib/search/index";
import { VOCAB } from "@/lib/content/vocab";
import { PHRASES } from "@/lib/content/phrases";
import { GRAMMAR_QUESTIONS } from "@/lib/content/grammar-questions";
import { READING_PASSAGES } from "@/lib/content/reading";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home,
  calendar: Calendar,
  "book-open": BookOpen,
  mic: Mic,
  "file-text": FileText,
  book: Book,
  "pen-tool": PenTool,
  "volume-2": Volume2,
  headphones: Headphones,
  zap: Zap,
  award: Award,
  map: Map,
  settings: Settings,
  bot: Bot,
};

type Props = {
  open: boolean;
  onClose: () => void;
};

export function GlobalSearch({ open, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const router = useRouter();

  const index = useMemo(() => buildSearchIndex(VOCAB, PHRASES, GRAMMAR_QUESTIONS, READING_PASSAGES), []);

  const results = useMemo(() => searchIndex(index, query, 12), [index, query]);

  const getIconComponent = useCallback((iconName: string) => {
    return ICONS[iconName] ?? ICONS["file-text"];
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const go = useCallback((href: string) => {
    onClose();
    router.push(href);
  }, [onClose, router]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && results[selectedIndex]) {
        go(results[selectedIndex].href);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, results, selectedIndex, go, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm từ, ngữ pháp, bài đọc, điều hướng… (Cmd/Ctrl+K)"
            className="flex-1 bg-transparent text-sm outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-primary"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {query.trim() === "" ? (
            <div className="p-4 space-y-3">
              <p className="px-2 text-xs text-muted-foreground">Gõ để tìm. Nhấn <kbd className="rounded border px-1">Esc</kbd> để đóng.</p>
              <div className="grid grid-cols-2 gap-2 px-2">
                {NAV_GROUPS.flatMap((group) =>
                  group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => go(item.href)}
                      className="flex items-center gap-2 p-2 rounded-lg border hover:bg-primary/5 text-left text-sm"
                    >
                      <item.icon className="h-4 w-4 text-muted-foreground" />
                      <span>
                        <span className="block font-medium">{item.title}</span>
                        <span className="block text-[11px] text-muted-foreground">{item.subtitle}</span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Không tìm thấy kết quả cho “{query}”.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {results.map((result, idx) => (
                <li key={result.id}>
                  <button
                    type="button"
                    onClick={() => go(result.href)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 px-4 py-3 text-left",
                      idx === selectedIndex && "bg-primary/5"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      {result.type === "nav" && (() => {
                        const Icon = getIconComponent(result.icon);
                        return Icon ? <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" /> : null;
                      })()}
                      <span>
                        <span className={cn("block text-sm font-medium", result.type === "vocab" && "hanzi")}>
                          {result.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {result.subtitle}
                        </span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      {result.type === "nav" ? "Điều hướng" : result.type === "vocab" ? `HSK ${result.hskLevel}` : result.type === "phrase" ? result.category : result.type === "grammar" ? `Cấp ${result.level}` : `Cấp ${result.level}`}
                      <CornerDownLeft className="h-3 w-3" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

const NAV_GROUPS = [
  {
    label: "Học tập",
    items: [
      { id: "today", title: "Hôm nay", subtitle: "Bài học hôm nay", href: "/today", icon: Calendar },
      { id: "vocab", title: "Từ vựng", subtitle: "Flashcard FSRS", href: "/vocab", icon: BookOpen },
      { id: "speaking", title: "Speaking Gym", subtitle: "Nói, Shadowing, AI", href: "/speaking", icon: Mic },
      { id: "grammar", title: "Ngữ pháp", subtitle: "Bài học & Quiz", href: "/grammar", icon: FileText },
      { id: "reading", title: "Đọc hiểu", subtitle: "Karaoke, tra từ", href: "/reading", icon: Book },
      { id: "writing", title: "Viết chữ", subtitle: "Thứ tự nét", href: "/writing", icon: PenTool },
      { id: "pinyin", title: "Phát âm", subtitle: "Tone Trainer", href: "/pinyin", icon: Volume2 },
      { id: "dictation", title: "Nghe chép", subtitle: "Dictation", href: "/dictation", icon: Headphones },
      { id: "reflex", title: "Phản xạ", subtitle: "Việt→Trung", href: "/reflex", icon: Zap },
    ],
  },
  {
    label: "Thi & Lộ trình",
    items: [
      { id: "hsk-mock", title: "Thi thử", subtitle: "HSK/HSKK/TOCFL", href: "/hsk-mock", icon: Award },
      { id: "roadmap", title: "Lộ trình", subtitle: "HSK 1-9 coverage", href: "/roadmap", icon: Map },
    ],
  },
  {
    label: "Công cụ",
    items: [
      { id: "tutor", title: "AI Tutor", subtitle: "Chat, sửa câu", href: "/tutor", icon: Bot },
      { id: "settings", title: "Cài đặt", subtitle: "Hồ sơ, tài khoản", href: "/settings", icon: Settings },
      { id: "dashboard", title: "Dashboard", subtitle: "XP, Streak, thẻ", href: "/dashboard", icon: Home },
    ],
  },
];
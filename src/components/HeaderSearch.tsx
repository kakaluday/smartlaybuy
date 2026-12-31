"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { tweenBase } from "@/lib/motion";

const SearchUi = createContext<{ open: boolean; setOpen: (open: boolean) => void } | null>(null);

export function HeaderSearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return <SearchUi.Provider value={value}>{children}</SearchUi.Provider>;
}

function useSearchUi() {
  const ctx = useContext(SearchUi);
  if (!ctx) throw new Error("Header search must be used within HeaderSearchProvider");
  return ctx;
}

function SearchForm({ autoFocus = false }: { autoFocus?: boolean }) {
  return (
    <form action="/shop" className="relative min-w-0 w-full">
      <input
        type="search"
        name="q"
        placeholder="Search phones, TVs, laptops"
        aria-label="Search products"
        autoFocus={autoFocus}
        className="h-10 w-full rounded-full border border-[var(--line)] bg-[var(--surface)] py-2 pl-4 pr-12 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--primary)] text-white transition hover:bg-[var(--primary-hover)]"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
}

export function HeaderSearchDesktop() {
  return (
    <div className="relative mx-auto hidden min-w-0 max-w-xl flex-1 md:block">
      <SearchForm />
    </div>
  );
}

export function HeaderSearchToggle() {
  const { open, setOpen } = useSearchUi();
  return (
    <button
      type="button"
      className="header-search-toggle inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] md:hidden"
      aria-expanded={open}
      aria-label={open ? "Close search" : "Search products"}
      onClick={() => setOpen(!open)}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function HeaderSearchPanel() {
  const { open } = useSearchUi();
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          className="header-search-mobile is-open md:hidden"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={tweenBase}
        >
          <SearchForm autoFocus />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { tweenBase } from "@/lib/motion";

export type FaqEntry = {
  q: string;
  a: ReactNode;
};

export function FaqAccordion({
  items,
  defaultOpen = 0,
  variant = "card",
}: {
  items: FaqEntry[];
  defaultOpen?: number | null;
  variant?: "card" | "plain";
}) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const baseId = useId();

  return (
    <div className={variant === "plain" ? "home-faq" : "mt-8 space-y-3"}>
      {items.map((item, index) => {
        const expanded = open === index;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;
        return (
          <div key={item.q} className={variant === "plain" ? "home-faq-item" : "faq-item"}>
            <button
              type="button"
              id={buttonId}
              className="faq-trigger"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setOpen(expanded ? null : index)}
            >
              <span>{item.q}</span>
              <span className="faq-trigger-icon" aria-hidden>
                {expanded ? "–" : "+"}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {expanded ? (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={tweenBase}
                  className="faq-panel"
                >
                  <div className={variant === "plain" ? "home-faq-copy" : "mt-3 text-sm leading-relaxed text-[var(--muted)]"}>
                    {item.a}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

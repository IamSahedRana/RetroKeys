"use client";

import { useState } from "react";
import { track } from "@/lib/track";

type AccordionItemData = {
  title: string;
  content: React.ReactNode;
  icon?: string;
};

export function InfoAccordion({ items }: { items: AccordionItemData[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="flex flex-col divide-y divide-outline-variant">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.title} className="accordion-item" data-open={isOpen ? "true" : "false"}>
            <button
              type="button"
              onClick={() => {
                const next = isOpen ? null : index;
                if (next !== null) track("faq_open", { which: item.title });
                setOpenIndex(next);
              }}
              className={`w-full flex items-center justify-between gap-md py-md px-sm rounded-DEFAULT text-left transition-colors duration-state-change ${isOpen ? "bg-light-blue" : ""}`}
              aria-expanded={isOpen}
            >
              <div className="flex items-center gap-md">
                {item.icon ? (
                  <span className="material-symbols-outlined text-[20px] text-on-panel-grey shrink-0" aria-hidden="true">{item.icon}</span>
                ) : null}
                <span className={`acc-label font-title text-title-sm text-on-panel-grey ${isOpen ? "underline" : ""}`} data-design-text-token="title-sm">{item.title}</span>
              </div>
              <span className={`acc-chev material-symbols-outlined text-[20px] text-on-panel-grey transition-transform duration-accordion-expand shrink-0 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true">expand_more</span>
            </button>
            {isOpen ? (
              <div className="accordion-content">
                <div className="accordion-inner px-sm pb-md flex flex-col gap-sm font-body text-body-sm text-on-surface-secondary">
                  {item.content}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function DarkFaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="divide-y divide-on-navy/20">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.question} className="accordion-item" data-open={isOpen ? "true" : "false"}>
            <button
              type="button"
              onClick={() => {
                const next = isOpen ? null : index;
                if (next !== null) track("faq_open", { which: item.question });
                setOpenIndex(next);
              }}
              className={`w-full flex items-center justify-between gap-md py-md px-sm rounded-DEFAULT text-left transition-colors duration-state-change ${isOpen ? "bg-navy-hover" : ""}`}
              aria-expanded={isOpen}
            >
              <span className={`acc-label font-title text-title-sm text-on-navy ${isOpen ? "underline" : ""}`} data-design-text-token="title-sm">{item.question}</span>
              <span className={`acc-chev material-symbols-outlined text-[20px] text-on-navy transition-transform duration-accordion-expand shrink-0 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true">expand_more</span>
            </button>
            {isOpen ? (
              <div className="accordion-content">
                <div className="accordion-inner px-sm pb-md">
                  <p className="font-body text-body-sm text-on-navy/90" data-design-text-token="body-sm">{item.answer}</p>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function PlusFaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="divide-y divide-outline-variant">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.question} className="accordion-item" data-open={isOpen ? "true" : "false"}>
            <button
              type="button"
              onClick={() => {
                const next = isOpen ? null : index;
                if (next !== null) track("faq_open", { which: item.question });
                setOpenIndex(next);
              }}
              className="w-full flex items-center justify-between gap-md py-md text-left"
              aria-expanded={isOpen}
            >
              <span className="font-label text-label-lg text-on-panel-grey" data-design-text-token="label-lg">{item.question}</span>
              <span className="plus-icon font-headline text-title-md text-on-panel-grey shrink-0" aria-hidden="true">{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen ? (
              <div className="accordion-content">
                <div className="accordion-inner pb-md">
                  <p className="font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">{item.answer}</p>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

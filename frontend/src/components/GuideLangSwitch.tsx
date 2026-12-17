import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { LANGUAGE_BADGE, LANGUAGES, type Language } from "@/lib/i18n/language";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { cn } from "@/lib/classNames";

function FlagUk({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0 60 40M60 0 0 40" stroke="#C8102E" strokeWidth="4" />
      <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="12" />
      <path d="M30 0v40M0 20h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

function FlagUa({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
      <rect width="60" height="20" fill="#0057B7" />
      <rect y="20" width="60" height="20" fill="#FFD700" />
    </svg>
  );
}

function FlagBy({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
      <rect width="60" height="40" fill="#fff" />
      <rect y="13.33" width="60" height="13.34" fill="#E4002B" />
    </svg>
  );
}

function LangFlag({ lang, className }: { lang: Language; className?: string }) {
  if (lang === "uk") {
    return <FlagUa className={className} />;
  }
  if (lang === "be") {
    return <FlagBy className={className} />;
  }
  return <FlagUk className={className} />;
}

export function GuideLangSwitch({
  lang,
  onLangChange,
}: {
  lang: Language;
  onLangChange: (lang: Language) => void;
}) {
  const [open, setOpen] = useState(false);
  useTelegramBack(open ? () => setOpen(false) : null);

  return (
    <div className="gazette-lang-menu">
      <button
        type="button"
        className="gazette-header-action gazette-lang-menu-button"
        aria-label={`Guide language: ${LANGUAGE_BADGE[lang]}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <LangFlag lang={lang} className="gazette-guide-flag" />
        <ChevronDown className="gazette-lang-menu-chevron" strokeWidth={2} aria-hidden="true" />
      </button>
      {open && (
        <LangMenuList
          lang={lang}
          onChoose={(choice) => {
            setOpen(false);
            onLangChange(choice);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </div>
  );
}

type LangMenuListProps = {
  lang: Language;
  onChoose: (lang: Language) => void;
  onDismiss: () => void;
};

function LangMenuList({ lang, onChoose, onDismiss }: LangMenuListProps) {
  return (
    <>
      <button
        type="button"
        className="gazette-lang-menu-backdrop"
        aria-label="Close language menu"
        tabIndex={-1}
        onClick={onDismiss}
      />
      <ul className="gazette-lang-menu-list" role="menu" aria-label="Guide language">
        {LANGUAGES.map((option) => (
          <li key={option} role="none">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={option === lang}
              className={cn(
                "gazette-lang-menu-item",
                option === lang && "gazette-lang-menu-item-active",
              )}
              onClick={() => onChoose(option)}
            >
              <LangFlag lang={option} className="gazette-guide-flag" />
              <span>{LANGUAGE_BADGE[option]}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

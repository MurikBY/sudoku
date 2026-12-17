import { useState, type ReactNode } from "react";

import { LanguageProvider } from "@/components/LanguageProvider";
import type { Language } from "@/lib/i18n/language";

// The app keeps the language in useGameSettings; a test keeps it here, without the server.
export function TestLanguageProvider({
  initial,
  children,
}: {
  initial: Language;
  children: ReactNode;
}) {
  const [language, setLanguage] = useState(initial);
  return (
    <LanguageProvider language={language} setLanguage={setLanguage}>
      {children}
    </LanguageProvider>
  );
}

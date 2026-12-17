import type { ReactElement, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";

import type { Language } from "@/lib/i18n/language";
import { TestLanguageProvider } from "@/test/TestLanguageProvider";

// The providers are a wrapper, so a rerender keeps the same client and the chosen language.
export function renderWithQueryClient(ui: ReactElement, language: Language) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <TestLanguageProvider initial={language}>{children}</TestLanguageProvider>
    </QueryClientProvider>
  );
  return render(ui, { wrapper });
}

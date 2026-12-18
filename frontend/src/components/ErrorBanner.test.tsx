// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ErrorBanner } from "@/components/ErrorBanner";
import { TestLanguageProvider } from "@/test/TestLanguageProvider";

describe("ErrorBanner", () => {
  it("shows the message", () => {
    render(
      <TestLanguageProvider initial="en">
        <ErrorBanner message="err.server" />
      </TestLanguageProvider>,
    );

    expect(
      screen.getByText("Server error. Try again later.", { selector: "span" }),
    ).toBeInTheDocument();
  });

  it("appends the reconnecting note to the message in the interface language", () => {
    render(
      <TestLanguageProvider initial="be">
        <ErrorBanner message="err.offlineRetry" reconnecting />
      </TestLanguageProvider>,
    );

    expect(
      screen.getByText("Няма злучэння. Спрабуем зноў… · перападключэнне…", { selector: "span" }),
    ).toBeInTheDocument();
  });
});

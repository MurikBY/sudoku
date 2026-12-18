// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GuideRubric } from "@/components/InfoGuideRubrics";
import { infoGuideCopy } from "@/content/infoGuideCopy";
import type { GuideRubricId } from "@/content/infoGuideCopy";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function renderRubric(rubricId: GuideRubricId) {
  return renderWithQueryClient(
    <GuideRubric
      copy={infoGuideCopy("be")}
      rubricId={rubricId}
      assistIndex={2}
      onAssistIndexChange={vi.fn()}
      onOpenLearn={vi.fn()}
    />,
    "be",
  );
}

describe("GuideRubric", () => {
  it("names the levels by the dictionary", () => {
    renderRubric("difficulty");

    for (const level of ["Лёгкі", "Сярэдні", "Цяжкі"]) {
      expect(screen.getByRole("heading", { name: level })).toBeInTheDocument();
    }
  });

  it("names the board help as Settings does", () => {
    renderRubric("assists");

    expect(screen.getByRole("tab", { name: "Падсвечваць лініі і квадрат" })).toBeInTheDocument();
    expect(screen.getAllByText("Паказваць памылкі")).toHaveLength(2);
  });
});

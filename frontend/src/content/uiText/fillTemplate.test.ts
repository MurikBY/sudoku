import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { fillTemplate, renderTemplate, templatePlaces } from "@/content/uiText/fillTemplate";

describe("templatePlaces", () => {
  it("lists each named place once", () => {
    expect(templatePlaces("{a} of {b}, then {a} again")).toEqual(new Set(["a", "b"]));
    expect(templatePlaces("No places here.")).toEqual(new Set());
  });
});

describe("fillTemplate", () => {
  it("fills every place, including one that repeats", () => {
    expect(fillTemplate("Step {i}/{n}, {i} done", { i: 3, n: 9 })).toBe("Step 3/9, 3 done");
  });

  it("returns a template without places as it is", () => {
    expect(fillTemplate("Close", {})).toBe("Close");
  });

  it("throws when a place has no value", () => {
    expect(() => fillTemplate("Your {level} game ({time}) will end.", { level: "Easy" })).toThrow(
      "has no value for {time}",
    );
  });

  it("throws when a value has no place", () => {
    expect(() => fillTemplate("Close", { name: "x" })).toThrow("does not use {name}");
  });
});

describe("renderTemplate", () => {
  it("puts each node where its place is, with keys React accepts", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const link = createElement("a", { href: "https://t.me/x" }, "@x");

    const markup = renderToStaticMarkup(
      createElement(
        "p",
        null,
        renderTemplate("Made by {nick}. Ideas and bugs welcome.", { nick: link }),
      ),
    );

    expect(markup).toBe('<p>Made by <a href="https://t.me/x">@x</a>. Ideas and bugs welcome.</p>');
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("throws when a place has no node or a node has no place", () => {
    expect(() => renderTemplate("{copy} / {download}", { copy: "Copy" })).toThrow(
      "has no value for {download}",
    );
    expect(() => renderTemplate("{copy}", { copy: "Copy", extra: "x" })).toThrow(
      "does not use {extra}",
    );
  });
});

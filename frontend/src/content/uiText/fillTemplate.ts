import { createElement, Fragment, type ReactNode } from "react";

export type TemplateParams = Record<string, string | number>;

const PLACE_PATTERN = /\{(\w+)\}/g;

export function templatePlaces(template: string): Set<string> {
  return new Set(Array.from(template.matchAll(PLACE_PATTERN), (match) => match[1]));
}

function requireExactPlaces(template: string, names: string[]): void {
  const places = templatePlaces(template);
  for (const place of places) {
    if (!names.includes(place)) {
      throw new Error(`template "${template}" has no value for {${place}}`);
    }
  }
  for (const name of names) {
    if (!places.has(name)) {
      throw new Error(`template "${template}" does not use {${name}}`);
    }
  }
}

export function fillTemplate(template: string, params: TemplateParams): string {
  requireExactPlaces(template, Object.keys(params));
  return template.replace(PLACE_PATTERN, (_place, name: string) => String(params[name]));
}

// split keeps the captured place names at the odd positions.
export function renderTemplate(template: string, nodes: Record<string, ReactNode>): ReactNode[] {
  requireExactPlaces(template, Object.keys(nodes));
  return template
    .split(PLACE_PATTERN)
    .map((part, index) =>
      index % 2 === 0 ? part : createElement(Fragment, { key: index }, nodes[part]),
    );
}

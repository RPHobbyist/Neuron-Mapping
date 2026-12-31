/*
 * Neuron Mapping
 * Copyright (C) 2026 RP Hobbyist
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

import type { IndexableTemplateId } from "./seoContent";

export interface TemplateWorksheet {
  file: string;
  width: number;
  height: number;
  heading: string;
  description: string;
  imageAlt: string;
}

const PORTRAIT = { width: 1275, height: 1650 };
const LANDSCAPE = { width: 1650, height: 1275 };

const worksheets: Partial<Record<IndexableTemplateId, TemplateWorksheet>> = {
  "blank-mindmap": {
    file: "blank-mind-map",
    ...LANDSCAPE,
    heading: "Printable blank mind map",
    description: "A blank page to fill in by hand: an empty center, six main branches, and three lines for details on each one.",
    imageAlt: "Printable blank mind map with an empty center circle, six branches and lines for details"
  },
  "five-whys": {
    file: "5-whys-worksheet",
    ...PORTRAIT,
    heading: "Printable 5 Whys worksheet",
    description: "One page with a box for the problem, five boxes for the whys, the root cause, and the fix with its owner and due date.",
    imageAlt: "Printable 5 Whys worksheet with boxes for the problem, five whys, root cause and fix"
  },
  "cause-effect": {
    file: "blank-fishbone-diagram",
    ...LANDSCAPE,
    heading: "Printable blank fishbone diagram",
    description: "The classic fish shape, with the problem at the head, six labeled bones, and three lines for causes on each bone.",
    imageAlt: "Printable blank fishbone diagram with six cause categories and a box for the problem"
  },
  "product-launch-checklist": {
    file: "product-launch-checklist",
    ...PORTRAIT,
    heading: "Printable product launch checklist",
    description: "Twenty launch tasks with boxes to tick, in the same four groups as the map, plus space for an owner, a date and your own tasks.",
    imageAlt: "Printable product launch checklist with legal, landing page, marketing and support tasks to tick"
  }
};

export const WORKSHEETS_PATH = "/template-downloads/";

export const worksheetPdfPath = (sheet: TemplateWorksheet) => `${WORKSHEETS_PATH}pdf/${sheet.file}.pdf`;
export const worksheetImagePath = (sheet: TemplateWorksheet) => `${WORKSHEETS_PATH}${sheet.file}.png`;

export const templateWorksheets = Object.entries(worksheets) as [IndexableTemplateId, TemplateWorksheet][];

export const getTemplateWorksheet = (id: string): TemplateWorksheet | undefined =>
  templateWorksheets.find(([templateId]) => templateId === id)?.[1];

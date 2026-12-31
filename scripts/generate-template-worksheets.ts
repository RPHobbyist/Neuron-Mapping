/*
 * Neuron Mapping
 * Copyright (C) 2026 RP Hobbyist
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { jsPDF } from "jspdf";
import sharp from "sharp";
import { absoluteUrl, templatePath } from "../src/data/seoContent";
import { templateWorksheets, worksheetImagePath, worksheetPdfPath, type TemplateWorksheet } from "../src/data/templateWorksheets";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SHORT_MM = 215.9;
const LONG_MM = 279.4;
const MM_PER_PT = 25.4 / 72;

const INK = "#1e293b";
const MUTED = "#64748b";
const RULE = "#94a3b8";
const ACCENT = "#4f46e5";
const TINT = "#eef2ff";

type Point = [number, number];
type Shape =
  | { kind: "line"; from: Point; to: Point; color: string; weight: number }
  | { kind: "curve"; from: Point; c1: Point; c2: Point; to: Point; color: string; weight: number }
  | { kind: "box"; x: number; y: number; w: number; h: number; r: number; color: string; weight: number; fill?: string }
  | { kind: "circle"; x: number; y: number; r: number; color: string; weight: number; fill?: string }
  | { kind: "text"; x: number; y: number; text: string; size: number; color: string; bold?: boolean; align: "left" | "center"; link?: string };

class Sheet {
  readonly shapes: Shape[] = [];
  constructor(readonly width: number, readonly height: number) {}

  line(from: Point, to: Point, color = RULE, weight = 0.35) {
    this.shapes.push({ kind: "line", from, to, color, weight });
  }
  curve(from: Point, c1: Point, c2: Point, to: Point, color = ACCENT, weight = 0.8) {
    this.shapes.push({ kind: "curve", from, c1, c2, to, color, weight });
  }
  box(x: number, y: number, w: number, h: number, { r = 2.5, color = INK, weight = 0.5, fill = undefined as string | undefined } = {}) {
    this.shapes.push({ kind: "box", x, y, w, h, r, color, weight, fill });
  }
  circle(x: number, y: number, r: number, color = ACCENT, weight = 1) {
    this.shapes.push({ kind: "circle", x, y, r, color, weight, fill: "#ffffff" });
  }
  text(text: string, x: number, y: number, { size = 10, color = INK, bold = false, align = "left" as "left" | "center", link = undefined as string | undefined } = {}) {
    this.shapes.push({ kind: "text", text, x, y, size, color, bold, align, link });
  }
  frame(title: string, url: string) {
    this.text(title, 14, 19, { size: 18, bold: true });
    this.text(`Free template from Neuron Mapping: ${url.replace("https://", "")}`, this.width / 2, this.height - 8, { size: 8, color: MUTED, align: "center", link: url });
  }
}

const blankMindMap = (s: Sheet) => {
  const cx = s.width / 2;
  const cy = s.height / 2 + 4;
  for (const side of [-1, 1]) {
    for (const row of [-1, 0, 1]) {
      const y = cy + row * 58;
      const near = cx + side * 40;
      const far = near + side * 42;
      s.curve([cx + side * 14, cy + row * 14], [cx + side * 30, cy + row * 22], [cx + side * 26, y], [near, y]);
      for (const line of [-1, 0, 1]) {
        const lineY = y + line * 13;
        s.curve([far, y], [far + side * 5, y], [far + side * 4, lineY], [far + side * 10, lineY], RULE, 0.4);
        s.line([far + side * 10, lineY], [far + side * 45, lineY]);
      }
      s.box(Math.min(near, far), y - 9, 42, 18, { color: ACCENT, weight: 0.7, r: 4, fill: "#ffffff" });
    }
  }
  s.circle(cx, cy, 27);
};

const fiveWhys = (s: Sheet) => {
  const left = 14;
  const width = s.width - 28;
  s.text("Team:", left, 31, { color: MUTED });
  s.line([left + 12, 31.5], [left + 108, 31.5]);
  s.text("Date:", left + 118, 31, { color: MUTED });
  s.line([left + 129, 31.5], [left + width, 31.5]);

  const rows = ["Problem", "Why 1", "Why 2", "Why 3", "Why 4", "Why 5", "Root cause"];
  const height = 23;
  const gap = 5;
  rows.forEach((label, i) => {
    const y = 38 + i * (height + gap);
    const end = i === 0 || i === rows.length - 1;
    s.box(left, y, width, height, { color: end ? ACCENT : INK, weight: end ? 0.9 : 0.4, fill: end ? TINT : undefined });
    s.text(label, left + 4, y + 7, { size: 11, bold: true, color: end ? ACCENT : INK });
    const hint = i === 0 ? "What went wrong, when, and how often?" : i === rows.length - 1 ? "What can you change so it doesn't happen again?" : "Why did that happen?";
    s.text(hint, left + 34, y + 6.8, { size: 8, color: MUTED });
    if (i < rows.length - 1) {
      const x = left + 12;
      s.line([x, y + height], [x, y + height + gap], ACCENT, 0.7);
      s.line([x - 1.5, y + height + gap - 1.8], [x, y + height + gap], ACCENT, 0.7);
      s.line([x + 1.5, y + height + gap - 1.8], [x, y + height + gap], ACCENT, 0.7);
    }
  });

  const y = 38 + rows.length * (height + gap);
  s.box(left, y, 108, 26);
  s.text("Fix", left + 4, y + 7, { size: 11, bold: true });
  s.box(left + 112, y, 38, 26);
  s.text("Owner", left + 116, y + 7, { size: 11, bold: true });
  s.box(left + 154, y, width - 154, 26);
  s.text("Due", left + 158, y + 7, { size: 11, bold: true });
};

const fishbone = (s: Sheet) => {
  const spine = 113;
  const head = 217;
  s.line([14, spine], [head, spine], INK, 1.2);
  s.box(head, spine - 24, s.width - head - 14, 48, { color: ACCENT, weight: 1, fill: TINT });
  s.text("Problem", head + 4, spine - 16, { size: 11, bold: true, color: ACCENT });

  const bones: [string, number, -1 | 1][] = [
    ["Equipment", 76, -1], ["Materials", 140, -1], ["Process", 204, -1],
    ["Environment", 76, 1], ["People", 140, 1], ["Management", 204, 1],
  ];
  bones.forEach(([label, foot, side]) => {
    const tip: Point = [foot - 26, spine + side * 68];
    s.line([foot, spine], tip, INK, 0.8);
    s.box(tip[0] - 19, side === -1 ? tip[1] - 11 : tip[1], 38, 11, { color: ACCENT, weight: 0.7, fill: TINT });
    s.text(label, tip[0], tip[1] + (side === -1 ? -3.8 : 7.2), { size: 11, bold: true, align: "center" });
    for (const t of [0.26, 0.52, 0.78]) {
      const x = foot - 26 * t;
      const y = spine + side * 68 * t;
      s.line([x, y], [x - 36, y]);
    }
  });
};

const LAUNCH_TASKS: [string, string[]][] = [
  ["Legal", ["Terms of service published", "Privacy policy covers the new product", "GDPR and other data rules checked", "Trademarks and licenses cleared", "Labels and safety information approved"]],
  ["Landing pages", ["Copy and prices checked", "Page title and description written", "Images and screenshots up to date", "Sign-up or checkout tested", "Pages tested on a phone"]],
  ["Marketing", ["Launch email scheduled", "Social posts scheduled", "Ads and budget approved", "Press and community posts ready", "Current customers told"]],
  ["Support", ["Help docs published", "FAQ written", "Support team trained", "Contact form and inbox tested", "Plan agreed for problems on the day"]],
];

const launchChecklist = (s: Sheet) => {
  const left = 14;
  const right = s.width - 14;
  s.text("Product:", left, 31, { color: MUTED });
  s.line([left + 17, 31.5], [left + 108, 31.5]);
  s.text("Launch date:", left + 118, 31, { color: MUTED });
  s.line([left + 142, 31.5], [right, 31.5]);

  const row = 7.4;
  let y = 38;
  LAUNCH_TASKS.forEach(([group, tasks]) => {
    s.box(left, y, right - left, 8, { color: TINT, weight: 0.2, fill: TINT, r: 1.5 });
    s.text(group, left + 3, y + 5.6, { size: 11, bold: true, color: ACCENT });
    s.text("Owner", left + 114, y + 5.4, { size: 8, color: MUTED });
    s.text("Due", left + 156, y + 5.4, { size: 8, color: MUTED });
    y += 8;
    [...tasks, ""].forEach((task) => {
      const base = y + row - 1.6;
      s.box(left + 3, y + 1.9, 4, 4, { r: 0.6, weight: 0.4 });
      if (task) s.text(task, left + 11, base);
      else s.line([left + 11, base + 0.6], [left + 106, base + 0.6]);
      s.line([left + 114, base + 0.6], [left + 150, base + 0.6]);
      s.line([left + 156, base + 0.6], [right, base + 0.6]);
      y += row;
    });
    y += 3.6;
  });
};

const DRAW: Record<string, { title: string; draw: (s: Sheet) => void }> = {
  "blank-mindmap": { title: "Mind map", draw: blankMindMap },
  "five-whys": { title: "5 Whys root cause analysis", draw: fiveWhys },
  "cause-effect": { title: "Fishbone diagram", draw: fishbone },
  "product-launch-checklist": { title: "Product launch checklist", draw: launchChecklist },
};

const escapeXml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const toSvg = ({ width, height, shapes }: Sheet): string => {
  const body = shapes.map((shape) => {
    const stroke = shape.kind === "text" ? "" : `stroke="${shape.color}" stroke-width="${shape.weight}" stroke-linecap="round"`;
    switch (shape.kind) {
      case "line": return `<path d="M ${shape.from} L ${shape.to}" fill="none" ${stroke}/>`;
      case "curve": return `<path d="M ${shape.from} C ${shape.c1} ${shape.c2} ${shape.to}" fill="none" ${stroke}/>`;
      case "box": return `<rect x="${shape.x}" y="${shape.y}" width="${shape.w}" height="${shape.h}" rx="${shape.r}" fill="${shape.fill ?? "none"}" ${stroke}/>`;
      case "circle": return `<circle cx="${shape.x}" cy="${shape.y}" r="${shape.r}" fill="${shape.fill ?? "none"}" ${stroke}/>`;
      case "text": return `<text x="${shape.x}" y="${shape.y}" font-family="Arial, Helvetica, sans-serif" font-size="${shape.size * MM_PER_PT}" font-weight="${shape.bold ? 700 : 400}" fill="${shape.color}" text-anchor="${shape.align === "center" ? "middle" : "start"}">${escapeXml(shape.text)}</text>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#ffffff"/>${body.join("")}</svg>`;
};

const toPdf = ({ width, height, shapes }: Sheet, title: string): Buffer => {
  const pdf = new jsPDF({ unit: "mm", format: "letter", orientation: width > height ? "landscape" : "portrait", compress: true });
  pdf.setProperties({ title: `${title} template`, creator: "Neuron Mapping" });
  pdf.setCreationDate(new Date("2026-01-01T00:00:00Z"));
  pdf.setFileId("0".repeat(32));
  pdf.setLineCap("round");
  shapes.forEach((shape) => {
    if (shape.kind === "text") {
      pdf.setFont("helvetica", shape.bold ? "bold" : "normal");
      pdf.setFontSize(shape.size);
      pdf.setTextColor(shape.color);
      pdf.text(shape.text, shape.x, shape.y, { align: shape.align });
      if (shape.link) {
        const w = pdf.getTextWidth(shape.text);
        pdf.link(shape.align === "center" ? shape.x - w / 2 : shape.x, shape.y - 3, w, 4, { url: shape.link });
      }
      return;
    }
    pdf.setDrawColor(shape.color);
    pdf.setLineWidth(shape.weight);
    const fill = shape.kind === "box" || shape.kind === "circle" ? shape.fill : undefined;
    if (fill) pdf.setFillColor(fill);
    const style = fill ? "FD" : "S";
    if (shape.kind === "line") pdf.line(...shape.from, ...shape.to);
    else if (shape.kind === "box") pdf.roundedRect(shape.x, shape.y, shape.w, shape.h, shape.r, shape.r, style);
    else if (shape.kind === "circle") pdf.circle(shape.x, shape.y, shape.r, style);
    else {
      const [x, y] = shape.from;
      const relative = [shape.c1, shape.c2, shape.to].flatMap(([px, py]) => [px - x, py - y]);
      pdf.lines([relative], x, y, [1, 1], "S");
    }
  });
  return Buffer.from(pdf.output("arraybuffer"));
};

const write = (sitePath: string, data: Buffer) => {
  const target = path.join(ROOT, "public", sitePath);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, data);
  return `${Math.round(data.length / 1024)} KB`;
};

const makeSheet = (id: string, worksheet: TemplateWorksheet) => {
  const plan = DRAW[id];
  if (!plan) throw new Error(`generate-template-worksheets: nothing draws the "${id}" worksheet`);
  const landscape = worksheet.width > worksheet.height;
  const sheet = new Sheet(landscape ? LONG_MM : SHORT_MM, landscape ? SHORT_MM : LONG_MM);
  plan.draw(sheet);
  sheet.frame(plan.title, absoluteUrl(templatePath(id)));
  return { sheet, title: plan.title };
};

for (const [id, worksheet] of templateWorksheets) {
  const { sheet, title } = makeSheet(id, worksheet);
  const raster = new Resvg(toSvg(sheet), { fitTo: { mode: "width", value: worksheet.width }, font: { loadSystemFonts: true, defaultFontFamily: "Arial" } }).render().asPng();
  const png = await sharp(raster).png({ palette: true, compressionLevel: 9 }).toBuffer();
  console.log(`  ${id}: ${write(worksheetPdfPath(worksheet), toPdf(sheet, title))} PDF, ${write(worksheetImagePath(worksheet), png)} image`);
}

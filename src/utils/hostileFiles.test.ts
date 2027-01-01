/*
 * Neuron Mapping
 * Copyright (C) 2026 RP Hobbyist
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

// Files and links made to harm the person who opens them.

import { describe, expect, it } from 'vitest';

import { isThumbnail, parseSavedMap } from '@/lib/mapDocument';
import { MindMapNodeSchema } from '@/lib/schemas';
import { MindMapNode } from '@/types/mindmap';
import { sanitizeUrl } from '@/utils/common';
import { toCSV } from '@/utils/exporters';
import { iconMap } from '@/utils/iconLibrary';
import { parseContent } from '@/utils/parsers';
import { SpatialIndex } from '@/utils/spatialIndex';

const parse = (fields: Record<string, unknown>) => MindMapNodeSchema.parse({ id: 'a', text: 'x', parentId: null, ...fields });

describe('links that only look local', () => {
    it.each(['//evil.example/x', '/\\evil.example/x', '\\\\evil.example\\share', '/\t/evil.example/x'])('spells out where %j goes', (link) => {
        expect(sanitizeUrl(link)).toMatch(/^https:\/\/evil\.example/);
    });

    it('drops a bare pair of slashes and keeps a path on this site', () => {
        expect(sanitizeUrl('//')).toBeUndefined();
        expect(sanitizeUrl('/templates')).toBe('/templates');
    });
});

describe('numbers that would freeze the canvas', () => {
    it('reads far positions and sizes as unset', () => {
        const node = parse({ x: 1e300, y: -1e300, width: 1e9, height: 1e9 });
        expect(node).toMatchObject({ x: 0, y: 0 });
        expect(node.width).toBeUndefined();
        expect(node.height).toBeUndefined();
    });

    it('indexes boxes of any size and still finds them', () => {
        const huge = { x1: -1e9, y1: -1e9, x2: 1e9, y2: 1e9 };
        const far = { x1: 1e300, y1: 0, x2: 1e300, y2: 1 };
        const index = new SpatialIndex([huge, far]);
        const view = { x1: 0, y1: 0, x2: 10, y2: 10 };
        expect(index.query(view)).toEqual([huge]);
        expect(index.any(view)).toBe(true);
    });
});

describe('names every object has', () => {
    it('are not colours or icons', () => {
        expect(parse({ color: 'constructor' }).color).toBe('grey');
        expect(parse({ color: 'toString' }).color).toBe('grey');
        expect(iconMap.constructor).toBeUndefined();
    });
});

describe('long lines in Markdown', () => {
    it('are kept as typed instead of stalling the import', () => {
        const line = '['.repeat(200_000);
        const start = performance.now();
        const nodes = parseContent(`- ${line}`, 'md');
        expect(performance.now() - start).toBeLessThan(1000);
        expect(nodes.some(node => node.text === line)).toBe(true);
    });
});

describe('thumbnails', () => {
    it('are pictures, never addresses', () => {
        expect(isThumbnail('data:image/webp;base64,AA==')).toBe(true);
        expect(isThumbnail('https://tracker.example/x.png')).toBe(false);
    });
});

describe('formulas in CSV', () => {
    it('are defused at the start and after a semicolon', () => {
        const nodes = [parse({ text: 'a;=HYPERLINK("x")' }), parse({ id: 'b', parentId: 'a', text: '=1+1' })];
        const csv = toCSV(nodes as MindMapNode[]);
        expect(csv).toContain(";'=HYPERLINK");
        expect(csv).toContain("'=1+1");
    });
});

describe('a saved view far outside the canvas', () => {
    it('is ignored, and could not hang the index anyway', () => {
        const map = parseSavedMap({ id: 'm', name: 'n', nodes: [], viewport: { x: -1e300, y: 0, zoom: 1 } });
        expect(map?.viewport).toBeUndefined();
        const index = new SpatialIndex([{ x1: 0, y1: 0, x2: 1, y2: 1 }]);
        expect(index.query({ x1: 1e300, y1: 0, x2: 1e300, y2: 1 })).toEqual([]);
        expect(index.any({ x1: 1e300, y1: 0, x2: 1e300, y2: 1 })).toBe(false);
    });
});

describe('CSV round trip', () => {
    it('gives the text back without the added apostrophes', () => {
        const text = 'a;-b;="c"';
        const nodes = [parse({ text: 'Root' }), parse({ id: 'b', parentId: 'a', text })] as MindMapNode[];
        expect(parseContent(toCSV(nodes), 'csv').map(node => node.text)).toContain(text);
    });
});

describe('formatting on long lines', () => {
    it('still reads escapes, line breaks and links in a long line with few marks', () => {
        const long = 'word '.repeat(5000);
        const [, node] = parseContent(`# Root\n- ${long}<br>\\*kept\\* [site](https://example.com)`, 'md');
        expect(node.link).toBe('https://example.com');
        expect(node.text).toContain('\n*kept* site');
    });
});

/*
 * Neuron Mapping
 * Copyright (C) 2026 RP Hobbyist
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

const PAGES = [
    { id: 'blank-mindmap', heading: 'Blank Mind Map Template', file: 'blank-mind-map' },
    { id: 'five-whys', heading: '5 Whys Root Cause Analysis Template', file: '5-whys-worksheet' },
    { id: 'cause-effect', heading: 'Fishbone Diagram Template (Cause and Effect)', file: 'blank-fishbone-diagram' },
    { id: 'product-launch-checklist', heading: 'Product Launch Checklist Template', file: 'product-launch-checklist' },
];

for (const { id, heading, file } of PAGES) {
    test(`the ${id} page offers its worksheet as a PDF and an image`, async ({ page }) => {
        await page.goto(`/templates/${id}/`);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);

        for (const [name, extension, signature] of [['Download PDF', 'pdf', '%PDF'], ['Download image (PNG)', 'png', '\x89PNG']]) {
            const downloading = page.waitForEvent('download');
            await page.getByRole('link', { name }).click();
            const download = await downloading;
            expect(download.suggestedFilename()).toBe(`${file}.${extension}`);
            expect((await readFile(await download.path())).subarray(0, 4).toString('latin1')).toBe(signature);
        }
    });
}

test('a template without a worksheet does not offer one', async ({ page }) => {
    await page.goto('/templates/swot-analysis/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download PDF' })).toHaveCount(0);
});

/*
 * Neuron Mapping
 * Copyright (C) 2026 RP Hobbyist
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

import { expect, test, type Page } from '@playwright/test';

import { node, preparePage, runCommand } from './helpers';

test.beforeEach(async ({ page }) => {
    await preparePage(page);
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New Map' }).click();
    await expect(node(page, 'Central Idea')).toBeVisible();
});

const canvas = (page: Page) => page.getByTestId('mindmap-canvas');
const nodes = (page: Page) => canvas(page).locator('[data-node-id]');
const selected = (page: Page) => canvas(page).locator('[data-selected]');
const highlighted = (page: Page) => canvas(page).locator('.ring-yellow-400');

const clickFreeLine = async (page: Page) => {
    const point = await page.evaluate(() => {
        for (const line of Array.from(document.querySelectorAll<SVGPathElement>('path[stroke="transparent"]'))) {
            const middle = line.getPointAtLength(line.getTotalLength() / 2).matrixTransform(line.getScreenCTM()!);
            if (document.elementFromPoint(middle.x, middle.y) === line) return { x: middle.x, y: middle.y };
        }
        return null;
    });
    expect(point).not.toBeNull();
    await page.mouse.click(point!.x, point!.y);
};

test('Delete removes the line that was clicked, not the topic selected before it', async ({ page }) => {
    await node(page, 'Topic 1').click();
    await clickFreeLine(page);
    await expect(page.getByTestId('delete-line')).toHaveCount(1);
    await expect(selected(page)).toHaveCount(0);

    const lines = canvas(page).locator('path[stroke="transparent"]');
    const before = await lines.count();
    await page.keyboard.press('Delete');
    await expect(lines).toHaveCount(before - 1);
    await expect(nodes(page)).toHaveCount(5);
});

const pasteBlocks = (page: Page, blocks: unknown) => page.evaluate((data) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('application/x-neuron-mapping-nodes+json', JSON.stringify(data));
    window.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
}, blocks);

test('pasting damaged blocks repairs or refuses them instead of crashing', async ({ page }) => {
    await pasteBlocks(page, [{ id: 'a', x: 0, y: 0, parentId: null }]);
    await expect(nodes(page)).toHaveCount(6);

    await pasteBlocks(page, ['nonsense', 7, null]);
    await expect(page.getByText("The copied blocks couldn't be read")).toBeVisible();
    await expect(nodes(page)).toHaveCount(6);
});

test('a map cannot be changed while presenting', async ({ page }) => {
    await runCommand(page, 'Present');
    await page.keyboard.press('p');
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await expect(nodes(page)).toHaveCount(5);

    await node(page, 'Topic 1').click({ force: true });
    await page.keyboard.press('Delete');
    await expect(selected(page)).toHaveCount(0);
    await expect(nodes(page)).toHaveCount(5);
    await node(page, 'Topic 1').dblclick({ force: true });
    await expect(page.locator('[data-node-text-editor]')).toHaveCount(0);
    await node(page, 'Topic 1').click({ button: 'right', force: true });
    await expect(page.getByTestId('context-menu')).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('context-menu')).toHaveCount(0);
    await node(page, 'Topic 1').click();
    await expect(selected(page)).toContainText('Topic 1');
});

test('search opens a topic outside the branch being shown', async ({ page }) => {
    await node(page, 'Topic 1').click({ button: 'right' });
    await page.getByRole('menuitem', { name: /Show Branch Only/ }).click();
    await expect(nodes(page)).toHaveCount(1);

    await page.keyboard.press('Control+f');
    await page.locator('#node-search-input').fill('Topic 3');
    await page.keyboard.press('Enter');
    await expect(selected(page)).toContainText('Topic 3');
    await expect(node(page, 'Topic 3')).toBeInViewport();
});

test('the pencil draws over a topic without moving or selecting it', async ({ page }) => {
    const before = (await node(page, 'Topic 1').boundingBox())!;
    await page.keyboard.press('p');
    await page.mouse.move(before.x + 5, before.y + 5);
    await page.mouse.down();
    await page.mouse.move(before.x + 30, before.y + 12, { steps: 5 });
    await page.mouse.up();

    await expect(canvas(page).locator('polyline')).toHaveCount(1);
    await expect(selected(page)).toHaveCount(0);
    const after = (await node(page, 'Topic 1').boundingBox())!;
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(1);
});

test('numbering one new map does not number the next', async ({ page }) => {
    await runCommand(page, 'number the topics');
    await expect(canvas(page).locator('[data-number]')).not.toHaveCount(0);
    await page.getByTitle('Back to templates').click();
    await page.getByRole('button', { name: 'New Map' }).click();
    await expect(node(page, 'Central Idea')).toBeVisible();
    await expect(canvas(page).locator('[data-number]')).toHaveCount(0);
});

test('a highlighted tag stays highlighted after a search', async ({ page }) => {
    await node(page, 'Topic 1').dblclick();
    await page.keyboard.type('Alpha #t1');
    await page.keyboard.press('Enter');
    const tag = canvas(page).getByRole('button', { name: '#t1' });
    await tag.click();
    await expect(highlighted(page)).toHaveCount(1);

    await page.keyboard.press('Control+f');
    await page.locator('#node-search-input').fill('Topic');
    await expect(highlighted(page)).toHaveCount(3);
    await page.keyboard.press('Escape');
    await expect(tag).toHaveAttribute('aria-pressed', 'true');
    await expect(highlighted(page)).toHaveCount(1);
});

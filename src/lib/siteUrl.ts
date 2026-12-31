/*
 * Neuron Mapping
 * Copyright (C) 2026 RP Hobbyist
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

declare const __SITE_URL__: string | undefined;

const DEFAULT_SITE_URL = "https://example.com";

export const cleanSiteUrl = (url: string | undefined): string => (url || DEFAULT_SITE_URL).replace(/\/+$/, "");

const fromProcess = () => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITE_SITE_URL;

export const SITE_URL = cleanSiteUrl(typeof __SITE_URL__ === "string" ? __SITE_URL__ : fromProcess());

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_URL } from './seo.ts';

/**
 * Page URL to image URLs, for image entries in the sitemap.
 * Read from the content files at config time, so it does not depend on the
 * Astro content layer. Prefers the JPG fallback, which every crawler reads.
 */
const ROOT = new URL('../content/', import.meta.url).pathname;

function frontmatterField(source: string, field: string): string | undefined {
	const block = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
	const line = block.match(new RegExp(`^${field}:\\s*(.+)$`, 'm'))?.[1]?.trim();
	return line?.replace(/^["']|["']$/g, '') || undefined;
}

type GalleryEntry = { src?: string; fallback?: string };

function imageUrl(entry: GalleryEntry): string | undefined {
	return entry.fallback?.trim() || entry.src?.trim() || undefined;
}

function workImages(): Map<string, string[]> {
	const dir = join(ROOT, 'work');
	const pages = new Map<string, string[]>();
	for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
		const source = readFileSync(join(dir, file), 'utf8');
		const slug = frontmatterField(source, 'slug') ?? file.replace(/\.md$/, '');
		const urls: string[] = [];
		const cover = frontmatterField(source, 'coverFallback') ?? frontmatterField(source, 'cover');
		if (cover) urls.push(cover);
		const galleryFile = frontmatterField(source, 'galleryFile');
		if (galleryFile) {
			const gallery = JSON.parse(readFileSync(join(dir, galleryFile), 'utf8')) as {
				images?: GalleryEntry[];
				documentation?: GalleryEntry[];
			};
			for (const entry of [...(gallery.images ?? []), ...(gallery.documentation ?? [])]) {
				const url = imageUrl(entry);
				if (url) urls.push(url);
			}
		}
		pages.set(`${SITE_URL}/${slug}`, [...new Set(urls)]);
	}
	return pages;
}

function writingImages(): Map<string, string[]> {
	const dir = join(ROOT, 'writing');
	const pages = new Map<string, string[]>();
	for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
		const source = readFileSync(join(dir, file), 'utf8');
		const slug = frontmatterField(source, 'slug') ?? file.replace(/\.md$/, '');
		const urls = [...source.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]);
		pages.set(`${SITE_URL}/writing/${slug}`, [...new Set(urls)]);
	}
	return pages;
}

export function sitemapImagesByPage(): Map<string, string[]> {
	return new Map([...workImages(), ...writingImages()]);
}

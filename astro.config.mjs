// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { isExcludedFromSitemap, SITEMAP_EXTRA_URLS } from './src/lib/seo.ts';
import { sitemapImagesByPage } from './src/lib/sitemap-images.ts';

const SITEMAP_IMAGES = sitemapImagesByPage();

// https://astro.build/config
export default defineConfig({
	site: 'https://art.adamsimms.xyz',
	output: 'static',
	// File output (`works.html`) so Cloudflare Pages serves `/works` without a
	// 308 to `/works/`. Directory output + trailingSlash never still redirected.
	trailingSlash: 'never',
	build: {
		format: 'file',
	},
	integrations: [
		sitemap({
			customPages: SITEMAP_EXTRA_URLS,
			filter: (page) => {
				try {
					const path = new URL(page).pathname.replace(/\/$/, '') || '/';
					return !isExcludedFromSitemap(path);
				} catch {
					return true;
				}
			},
			// Image entries so search engines tie each photograph to its page.
			serialize: (item) => {
				const images = SITEMAP_IMAGES.get(item.url.replace(/\/$/, ''));
				return images?.length ? { ...item, img: images.map((url) => ({ url })) } : item;
			},
		}),
	],
});

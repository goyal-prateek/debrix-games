import type { APIRoute } from 'astro';
import { games, categories } from '../data/games';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', '/games/', '/about/', ...categories.map(c => `/category/${c.slug}/`), ...games.map(g => `/play/${g.slug}/`)];
  const escape = (value: string) => value.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${site ? paths.map(path => `<url><loc>${escape(new URL(path, site).href)}</loc></url>`).join('') : ''}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};

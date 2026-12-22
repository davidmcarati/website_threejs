#!/usr/bin/env node
/**
 * Case-study generator for davidmcarati.info
 *
 * Reads   work_src/<slug>.md   (markdown with the same frontmatter as the blog, plus
 *                               kicker, points, card and links)
 * Writes  work/<slug>/index.html
 *         the cards between the "work:generated" markers in index.html
 *
 * The older case studies (president, showup, citykit, …) are hand-written pages
 * and are not touched. After this, run tools/build-blog.mjs: it writes sitemap.xml
 * and llms-full.txt, and both list these pages.
 *
 * No dependencies. Run:  node tools/build-work.mjs
 */

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SITE, GTAG, NAV, FOOTER, HEAD_COMMON, parseFrontmatter, escapeHtml, mdToHtml } from './build-blog.mjs';

const SRC = join(ROOT, 'work_src');
const OUT = join(ROOT, 'work');

/** Curated order on the home page; anything new lands at the end alphabetically. */
const ORDER = [
    'agent-harness',
    'kaghak-online',
    'telegram-bridge',
    'time-tracker-over-telegram',
    'blank-page-to-customer-cloud',
    'nova',
    'ultimate-ui-kit',
    'anykbtops',
];

/** Card background variants defined in assets/css/site.css, assigned in order. */
const VARIANTS = ['case-card-kaghak', 'case-card-teal', 'case-card-fly', 'case-card-factory',
    'case-card-neuro', 'case-card-president', 'case-card-night', ''];

const START = '<!-- work:generated:start (written by tools/build-work.mjs) -->';
const END = '<!-- work:generated:end -->';

const attr = (s) => escapeHtml(s).replace(/"/g, '&quot;');

function load() {
    const studies = readdirSync(SRC).filter(f => f.endsWith('.md')).map(file => {
        const { meta, body } = parseFrontmatter(readFileSync(join(SRC, file), 'utf8'));
        for (const key of ['title', 'subtitle', 'slug', 'kicker', 'card']) {
            if (!meta[key]) throw new Error(`${file}: missing ${key}`);
        }
        const words = body.split(/\s+/).filter(Boolean).length;
        const date = meta.date || '2026-12-22';
        return {
            slug: meta.slug,
            title: meta.title,
            subtitle: meta.subtitle,
            kicker: meta.kicker,
            card: meta.card,
            date,
            dateHuman: new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }),
            tags: (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean),
            points: (meta.points || '').split('|').map(t => t.trim()).filter(Boolean),
            links: (meta.links || '').split(';').map(t => t.trim()).filter(Boolean).map(t => {
                const [label, url] = t.split('|').map(x => x.trim());
                if (!label || !/^https:\/\//.test(url || '')) throw new Error(`${file}: bad link "${t}"`);
                return { label, url };
            }),
            words,
            minutes: Math.max(1, Math.round(words / 220)),
            html: mdToHtml(body),
        };
    });
    studies.sort((a, b) => {
        const ia = ORDER.indexOf(a.slug), ib = ORDER.indexOf(b.slug);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.slug.localeCompare(b.slug);
    });
    return studies;
}

function page(s, prev, next) {
    const url = `${SITE}/work/${s.slug}/`;
    const fullTitle = `${s.title} — David Mkrtchian`;
    const ld = JSON.stringify([
        {
            '@context': 'https://schema.org',
            '@type': 'TechArticle',
            headline: s.title,
            description: s.subtitle,
            url,
            datePublished: s.date,
            dateModified: s.date,
            wordCount: s.words,
            timeRequired: `PT${s.minutes}M`,
            keywords: s.tags.join(', '),
            inLanguage: 'en',
            author: { '@type': 'Person', '@id': `${SITE}/#person`, name: 'David Mkrtchian', url: `${SITE}/` },
            publisher: { '@type': 'Person', '@id': `${SITE}/#person`, name: 'David Mkrtchian', url: `${SITE}/` },
            mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'David Mkrtchian', item: `${SITE}/` },
                { '@type': 'ListItem', position: 2, name: 'Work', item: `${SITE}/#work` },
                { '@type': 'ListItem', position: 3, name: s.title, item: url },
            ],
        },
    ], null, 4);

    const tagsHtml = s.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('<span class="gold">·</span>');
    const linksHtml = s.links.length
        ? `\n            <div class="hero-actions case-links">\n${s.links.map(l => `                <a class="btn btn-ghost" href="${attr(l.url)}" target="_blank" rel="noopener">${escapeHtml(l.label)} →</a>`).join('\n')}\n            </div>`
        : '';
    const prevLink = prev
        ? `<a class="prev" href="/work/${prev.slug}/"><span>← Previous</span><strong>${escapeHtml(prev.title)}</strong></a>`
        : '<a class="prev placeholder" aria-hidden="true"></a>';
    const nextLink = next
        ? `<a class="next" href="/work/${next.slug}/"><span>Next →</span><strong>${escapeHtml(next.title)}</strong></a>`
        : '<a class="next placeholder" aria-hidden="true"></a>';

    return `<!DOCTYPE html>
<html lang="en">
<head>${GTAG}
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${attr(s.subtitle)}">
    <link rel="canonical" href="${url}">
    <meta property="og:title" content="${attr(s.title)}">
    <meta property="og:description" content="${attr(s.subtitle)}">
    <meta property="og:type" content="article">
    <meta property="og:url" content="${url}">
    <meta property="og:site_name" content="David Mkrtchian">
    <meta property="og:image" content="${SITE}/og-image.png">
    <meta property="article:published_time" content="${s.date}">
    <meta property="article:author" content="David Mkrtchian">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${attr(s.title)}">
    <meta name="twitter:description" content="${attr(s.subtitle)}">
    <meta name="twitter:image" content="${SITE}/og-image.png">
${HEAD_COMMON}
    <script type="application/ld+json">
${ld}
    </script>
</head>
<body>
${NAV}
    <main class="article-wrap">
        <a class="article-back" href="/#work">← All work</a>
        <header class="article-header">
            <p class="blog-kicker">${escapeHtml(s.kicker)}</p>
            <h1 class="article-title">${escapeHtml(s.title)}</h1>
            <p class="article-subtitle">${escapeHtml(s.subtitle)}</p>
            <div class="article-meta">
                <span><time datetime="${s.date}">${s.dateHuman}</time></span>
                <span class="gold">·</span>
                <span>${s.minutes} min read</span>
                <span class="gold">·</span>
                ${tagsHtml}
            </div>${linksHtml}
        </header>
        <article class="prose prose-wrap">
${s.html}
<hr>
<p><strong>Working on something like this?</strong> I take founding engineer, fractional CTO and AI consulting work, remotely and worldwide. Write to <a href="mailto:davidmcarati@gmail.com">davidmcarati@gmail.com</a>.</p>
        </article>
        <nav class="article-nav" aria-label="More case studies">
            ${prevLink}
            ${nextLink}
        </nav>
    </main>
${FOOTER}
    <script src="/assets/js/site.js" defer></script>
    <script src="/assets/js/conversion.js" defer></script>
</body>
</html>
`;
}

function card(s, i) {
    const variant = VARIANTS[i % VARIANTS.length];
    const points = s.points.map(p => `                            <span>${escapeHtml(p)}</span>`).join('\n');
    return `                <a class="case-card${variant ? ' ' + variant : ''} reveal" href="/work/${s.slug}/">
                    <div class="case-body">
                        <span class="play-kicker">${escapeHtml(s.kicker)}</span>
                        <span class="case-title">${escapeHtml(s.title)}</span>
                        <span class="case-desc">${escapeHtml(s.card)}</span>
                        <span class="case-points">
${points}
                        </span>
                        <span class="play-go">Read the case study →</span>
                    </div>
                </a>`;
}

// ---------------------------------------------------------------- build

const studies = load();

for (let i = 0; i < studies.length; i++) {
    const s = studies[i];
    const dir = join(OUT, s.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), page(s, studies[i - 1], studies[i + 1]));
    console.log(`✓ work/${s.slug}/  (${s.minutes} min, ${s.words} words)`);
}

const homePath = join(ROOT, 'index.html');
const home = readFileSync(homePath, 'utf8');
const a = home.indexOf(START), b = home.indexOf(END);
if (a < 0 || b < a) throw new Error('index.html: the work:generated markers are missing');
writeFileSync(homePath, home.slice(0, a + START.length) + '\n' + studies.map(card).join('\n') + '\n                ' + home.slice(b));
console.log(`✓ index.html  (${studies.length} cards)`);

console.log(`\nBuilt ${studies.length} case studies. Now run: node tools/build-blog.mjs`);

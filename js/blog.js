const blogListEl    = document.getElementById('blog-list');
const blogDetailEl  = document.getElementById('blog-detail');
const blogArticleEl = document.getElementById('blog-article');
const blogBackBtn   = document.getElementById('blog-back-btn');

let articlesCache = null;

// resolve paths relative to the HTML file, not whatever history.replaceState rewrote
const _base = document.baseURI.replace(/[^/]*$/, '');

// --- markdown → html ---

function parseMarkdown(md) {
    let html = '';
    const lines = md.split('\n');
    let inCodeBlock = false;
    let codeBlockContent = '';
    let inList = false;

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];

        if (line.trim().startsWith('```')) {
            if (inCodeBlock) {
                html += `<pre><code>${escapeHtml(codeBlockContent.trim())}</code></pre>`;
                codeBlockContent = '';
                inCodeBlock = false;
            } else {
                if (inList) { html += '</ul>'; inList = false; }
                inCodeBlock = true;
            }
            continue;
        }
        if (inCodeBlock) {
            codeBlockContent += line + '\n';
            continue;
        }

        if (inList && !line.trim().match(/^[-*]\s/)) {
            html += '</ul>';
            inList = false;
        }

        if (line.trim() === '') continue;

        if (line.startsWith('#### '))      html += `<h5>${inlineFormat(line.slice(5))}</h5>`;
        else if (line.startsWith('### '))   html += `<h4>${inlineFormat(line.slice(4))}</h4>`;
        else if (line.startsWith('## '))    html += `<h3>${inlineFormat(line.slice(3))}</h3>`;
        else if (line.startsWith('# '))     html += `<h2>${inlineFormat(line.slice(2))}</h2>`;
        else if (line.trim().match(/^[-*_]{3,}$/)) html += '<hr>';
        else if (line.trim().match(/^[-*]\s/)) {
            if (!inList) { html += '<ul>'; inList = true; }
            html += `<li>${inlineFormat(line.trim().slice(2))}</li>`;
        }
        else if (line.trim().startsWith('> '))
            html += `<blockquote>${inlineFormat(line.trim().slice(2))}</blockquote>`;
        else if (line.trim().match(/^!\[.*\]\(.*\)$/)) {
            const m = line.trim().match(/^!\[(.*?)\]\((.*?)\)$/);
            if (m) html += `<img src="${m[2]}" alt="${escapeHtml(m[1])}" class="blog-img">`;
        }
        else html += `<p>${inlineFormat(line)}</p>`;
    }

    if (inList) html += '</ul>';
    if (inCodeBlock) html += `<pre><code>${escapeHtml(codeBlockContent.trim())}</code></pre>`;

    return html;
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inlineFormat(text) {
    return text
        .replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" class="blog-img-inline">')
        .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>');
}

// --- fetch & render ---

export async function loadArticles() {
    if (articlesCache) { renderArticleList(); return; }

    try {
        const res = await fetch(`${_base}Articles/manifest.json?t=${Date.now()}`);
        if (!res.ok) throw new Error(`manifest.json ${res.status}`);
        const ids = await res.json();

        if (!ids.length) {
            blogListEl.innerHTML = '<p class="blog-empty">No articles yet — check back soon!</p>';
            blogDetailEl.style.display = 'none';
            blogListEl.style.display = '';
            return;
        }

        const articles = await Promise.all(ids.map(async (id) => {
            try {
                const mdRes = await fetch(`${_base}Articles/${id}.md?t=${Date.now()}`);
                if (!mdRes.ok) { console.warn(`[blog] ${id}.md → ${mdRes.status}`); return null; }
                const md = await mdRes.text();

                const titleMatch = md.match(/^#{1,3}\s+(.+)$/m);
                const title = titleMatch ? titleMatch[1].trim() : `Article ${id}`;

                let excerpt = '';
                for (const l of md.split('\n')) {
                    const trimmed = l.trim();
                    if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('!') && !trimmed.startsWith('```')) {
                        excerpt = trimmed.slice(0, 160);
                        if (trimmed.length > 160) excerpt += '…';
                        break;
                    }
                }

                return { id, title, excerpt, md };
            } catch (e) {
                console.warn(`[blog] failed to load ${id}.md`, e);
                return null;
            }
        }));

        articlesCache = articles.filter(Boolean);
        renderArticleList();

    } catch (err) {
        console.error('[blog] could not load articles:', err);
        blogListEl.innerHTML = '<p class="blog-empty">No articles yet — check back soon!</p>';
        blogDetailEl.style.display = 'none';
        blogListEl.style.display = '';
    }
}

function renderArticleList() {
    blogDetailEl.style.display = 'none';
    blogListEl.style.display = '';

    if (!articlesCache || !articlesCache.length) {
        blogListEl.innerHTML = '<p class="blog-empty">No articles yet — check back soon!</p>';
        return;
    }

    blogListEl.innerHTML = articlesCache.map(a => `
        <div class="blog-card" data-article-id="${a.id}">
            <div class="blog-card-cover" style="background-image: url('Articles/${a.id}.png')"></div>
            <div class="blog-card-body">
                <h3 class="blog-card-title">${escapeHtml(a.title)}</h3>
                <p class="blog-card-excerpt">${escapeHtml(a.excerpt)}</p>
                <span class="blog-card-read">Read →</span>
            </div>
        </div>
    `).join('');

    blogListEl.querySelectorAll('.blog-card').forEach(card => {
        const angle = (Math.random() - 0.5) * 3;
        card.style.setProperty('--pin-angle', `${angle.toFixed(2)}deg`);

        card.addEventListener('click', () => {
            const id = parseInt(card.dataset.articleId, 10);
            showArticle(id);
        });
    });
}

function showArticle(id) {
    const article = articlesCache?.find(a => a.id === id);
    if (!article) return;

    blogListEl.style.display = 'none';
    blogDetailEl.style.display = '';
    blogArticleEl.innerHTML = parseMarkdown(article.md);
    blogDetailEl.closest('.section-content')?.scrollTo({ top: 0, behavior: 'smooth' });
}

blogBackBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    renderArticleList();
});

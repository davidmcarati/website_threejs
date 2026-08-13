/* Site interactions: nav state, mobile menu, scroll reveals, stat counters. */
(function () {
    // --- nav background on scroll ---
    const nav = document.getElementById('site-nav');
    if (nav) {
        const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 24);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    // --- mobile menu ---
    const burger = document.getElementById('nav-burger');
    const links = document.querySelector('.nav-links');
    if (burger && links) {
        burger.addEventListener('click', () => {
            const open = links.classList.toggle('open');
            burger.setAttribute('aria-expanded', String(open));
        });
        links.addEventListener('click', (e) => {
            if (e.target.tagName === 'A') {
                links.classList.remove('open');
                burger.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // --- scroll reveals ---
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealEls = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach(el => el.classList.add('in'));
    } else {
        const io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    // stagger siblings slightly for a cascade
                    const delay = Math.min((entry.target.dataset.revealIndex || 0) * 70, 350);
                    entry.target.style.transitionDelay = `${delay}ms`;
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                }
            }
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        // assign per-parent stagger indices
        const counters = new Map();
        revealEls.forEach(el => {
            const p = el.parentElement;
            const n = counters.get(p) || 0;
            el.dataset.revealIndex = n;
            counters.set(p, n + 1);
            io.observe(el);
        });
    }

    // --- stat counters ---
    const stats = document.getElementById('stats');
    if (stats && !reduceMotion && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries, obs) => {
            if (!entries.some(e => e.isIntersecting)) return;
            obs.disconnect();
            stats.querySelectorAll('.stat-num').forEach(el => {
                const target = parseInt(el.dataset.count, 10);
                const dur = 1200;
                const t0 = performance.now();
                (function tick(now) {
                    const t = Math.min((now - t0) / dur, 1);
                    const eased = 1 - Math.pow(1 - t, 3);
                    el.textContent = Math.round(target * eased);
                    if (t < 1) requestAnimationFrame(tick);
                })(t0);
            });
        }, { threshold: 0.4 });
        io.observe(stats);
    }

    // --- footer year ---
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();

/*
 * Page RH : choix du CV et derniers articles de la veille.
 * Le routeur appelle window.initRhPage() après chaque chargement de templates/rh.html.
 */
(() => {
    const WATCH_URL = 'https://hn.algolia.com/api/v1/search_by_date?query=cybersecurity&tags=story&hitsPerPage=12';
    const WATCH_TIMEOUT = 10000;
    let articles = [];

    /* Choix du CV ---------------------------------------------------------- */
    function initCvMenu(cv) {
        const button = cv.querySelector('button');
        const menu = cv.querySelector('.rf-cv-menu');

        const toggle = open => {
            button.setAttribute('aria-expanded', String(open));
            menu.hidden = !open;
            if (open) menu.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        };

        button.addEventListener('click', () => toggle(menu.hidden));
        cv.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || menu.hidden) return;
            toggle(false);
            button.focus();
        });
        cv.addEventListener('focusout', event => {
            if (event.relatedTarget && !cv.contains(event.relatedTarget)) toggle(false);
        });
        document.addEventListener('click', function closeOutside(event) {
            if (!cv.isConnected) document.removeEventListener('click', closeOutside);
            else if (!cv.contains(event.target)) toggle(false);
        });

        hideMissingFiles(cv);
    }

    // Un PDF absent (404) n'a pas de lien. Une panne réseau ne masque rien.
    async function hideMissingFiles(cv) {
        await Promise.all([...cv.querySelectorAll('a')].map(async link => {
            try {
                const response = await fetch(link.href, { method: 'HEAD' });
                if (response.status === 404) link.closest('li').remove();
            } catch {
                // Lien conservé.
            }
        }));
        cv.querySelectorAll('[data-cv-group]').forEach(group => {
            if (!group.querySelector('a')) group.remove();
        });
        if (!cv.querySelector('a')) cv.remove();
    }

    /* Veille --------------------------------------------------------------- */
    function toArticle(hit) {
        if (typeof hit.title !== 'string' || !hit.title.trim()) return null;
        try {
            const url = new URL(hit.url || `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`);
            return url.protocol === 'https:' ? { title: hit.title.trim(), url: url.href, date: new Date(hit.created_at) } : null;
        } catch {
            return null;
        }
    }

    function formatDate(date) {
        if (Number.isNaN(date.getTime())) return '';
        const locale = window.siteI18n?.language === 'en' ? 'en-GB' : 'fr-FR';
        return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date);
    }

    function createCard({ title, url, date }) {
        const card = document.createElement('li');
        card.className = 'rf-watch-card';
        const time = document.createElement('p');
        time.className = 'rf-date';
        time.textContent = formatDate(date);
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.lang = 'en';
        link.textContent = title;
        card.append(time, link);
        return card;
    }

    function renderWatch(watch, message) {
        const status = watch.querySelector('.rf-watch-status');
        status.textContent = message;
        window.siteI18n?.apply(status);
        const list = watch.querySelector('.rf-watch-list');
        list.replaceChildren(...articles.map(createCard));
        list.hidden = articles.length === 0;
    }

    async function loadWatch(watch) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), WATCH_TIMEOUT);
        let message = 'Articles récents en anglais, indexés par Hacker News.';
        try {
            const response = await fetch(WATCH_URL, { signal: controller.signal });
            if (!response.ok) throw new Error(`Hacker News : ${response.status}`);
            const { hits } = await response.json();
            articles = hits.map(toArticle).filter(Boolean).slice(0, 3);
            if (!articles.length) throw new Error('Hacker News : aucun article');
        } catch (error) {
            console.warn('Veille indisponible :', error);
            articles = [];
            message = 'Les actualités ne sont pas disponibles pour le moment. Merci de réessayer plus tard.';
        } finally {
            clearTimeout(timeout);
        }
        if (watch.isConnected) renderWatch(watch, message);
    }

    // Les dates changent de format avec la langue.
    document.addEventListener('site-language-change', () => {
        document.querySelectorAll('[data-watch] .rf-date').forEach((element, index) => {
            element.textContent = formatDate(articles[index].date);
        });
    });

    window.initRhPage = container => {
        initCvMenu(container.querySelector('[data-cv]'));
        loadWatch(container.querySelector('[data-watch]'));
    };
})();

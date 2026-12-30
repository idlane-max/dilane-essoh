/*
 * Page RH : derniers articles de la veille.
 * Le routeur appelle window.initRhPage() après chaque chargement de templates/rh.html.
 */
(() => {
    const WATCH_URL = 'https://hn.algolia.com/api/v1/search_by_date?query=cybersecurity&tags=story&hitsPerPage=12';
    const WATCH_TIMEOUT = 10000;
    let articles = [];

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
        loadWatch(container.querySelector('[data-watch]'));
    };
})();

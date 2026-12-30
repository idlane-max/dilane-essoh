/*
 * Page de veille du parcours technique (templates/blog.html).
 * Le routeur appelle window.initBlogPage() après chaque chargement de la page,
 * et window.blogWatchCleanup() quand on la quitte.
 */
window.initBlogPage = () => {
    const topicSelect = document.getElementById('watch-topic');
    const refreshButton = document.getElementById('watch-refresh');
    const retryButton = document.getElementById('watch-retry');
    const status = document.getElementById('watch-status');
    const results = document.getElementById('watch-results');
    const t = value => window.siteI18n?.t(value) || value;
    let controller;
    let latestHits = [];
    let statusKey = 'loading';
    let updatedAt;

    const updateStatus = () => {
        const messages = {
            loading: 'Recherche des dernières actualités…',
            noResults: 'Aucun article disponible pour ce thème pour le moment.',
            timeout: 'Le chargement des actualités a expiré. Les sujets de veille ci-dessous restent disponibles.',
            unavailable: 'Flux temporairement indisponible. Les sujets de veille ci-dessous restent disponibles.'
        };
        status.textContent = statusKey === 'updated'
            ? `${t('Flux mis à jour le')} ${formatDate(updatedAt)}.`
            : t(messages[statusKey]);
        if (statusKey === 'loading') return;

        // « Réessayer » n'apparaît qu'en cas de panne ; le focus ne se perd pas quand il disparaît.
        const failed = statusKey === 'timeout' || statusKey === 'unavailable';
        if (!failed && document.activeElement === retryButton) status.focus();
        retryButton.hidden = !failed;
    };

    const isLoading = () => refreshButton.getAttribute('aria-disabled') === 'true';
    const setLoading = loading => {
        [refreshButton, retryButton].forEach(button => button.setAttribute('aria-disabled', String(loading)));
    };

    const formatDate = value => {
        const date = new Date(value);
        return Number.isNaN(date.getTime())
            ? ''
            : new Intl.DateTimeFormat(window.siteI18n?.language === 'en' ? 'en-GB' : 'fr-FR', {
                dateStyle: 'medium',
                timeStyle: 'short'
            }).format(date);
    };

    const renderArticles = hits => {
        latestHits = hits;
        results.replaceChildren();
        const articles = hits
            .filter(hit => typeof hit.title === 'string' && hit.title.trim())
            .slice(0, 6);

        articles.forEach(hit => {
            const card = document.createElement('article');
            card.className = 'live-watch-card';

            const date = document.createElement('p');
            date.className = 'live-watch-date';
            date.textContent = formatDate(hit.created_at);

            const title = document.createElement('h3');
            title.lang = 'en';
            title.textContent = hit.title;

            const link = document.createElement('a');
            let articleUrl;
            try {
                const href = hit.url || (hit.objectID
                    ? `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`
                    : '');
                if (!href) {
                    return;
                }
                articleUrl = new URL(href);
            } catch {
                return;
            }

            if (articleUrl.protocol !== 'https:') {
                return;
            }

            link.href = articleUrl.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = t('Lire l’article');
            link.setAttribute('aria-label', `${t('Lire l’article')} : ${hit.title}`);

            card.append(date, title, link);
            results.append(card);
        });
    };

    const loadArticles = async () => {
        controller?.abort();
        const requestController = new AbortController();
        controller = requestController;
        let timedOut = false;
        const timeout = window.setTimeout(() => {
            timedOut = true;
            requestController.abort();
        }, 10000);
        const query = topicSelect.value;
        const endpoint = new URL('https://hn.algolia.com/api/v1/search_by_date');
        endpoint.searchParams.set('query', query);
        endpoint.searchParams.set('tags', 'story');
        endpoint.searchParams.set('hitsPerPage', '6');

        setLoading(true);
        statusKey = 'loading';
        updateStatus();

        try {
            const response = await fetch(endpoint, {
                signal: requestController.signal,
                cache: 'no-store'
            });
            if (!response.ok) {
                throw new Error(`Hacker News : ${response.status}`);
            }

            const data = await response.json();
            if (!Array.isArray(data.hits)) {
                throw new Error('Hacker News : format inattendu');
            }

            renderArticles(data.hits);
            statusKey = results.childElementCount ? 'updated' : 'noResults';
            updatedAt = new Date();
            updateStatus();
        } catch (error) {
            // Requête remplacée par une plus récente, ou page quittée.
            if (controller !== requestController || (error.name === 'AbortError' && !timedOut)) return;
            console.warn('Veille indisponible :', error);
            renderArticles([]);
            statusKey = timedOut ? 'timeout' : 'unavailable';
            updateStatus();
        } finally {
            window.clearTimeout(timeout);
            if (controller === requestController) {
                setLoading(false);
            }
        }
    };

    const reload = () => {
        if (!isLoading()) loadArticles();
    };
    topicSelect.addEventListener('change', loadArticles);
    refreshButton.addEventListener('click', reload);
    retryButton.addEventListener('click', reload);
    const updateArticleDates = () => {
        renderArticles(latestHits);
        updateStatus();
    };
    document.addEventListener('site-language-change', updateArticleDates);

    window.blogWatchCleanup = () => {
        controller?.abort();
        topicSelect.removeEventListener('change', loadArticles);
        refreshButton.removeEventListener('click', reload);
        retryButton.removeEventListener('click', reload);
        document.removeEventListener('site-language-change', updateArticleDates);
        window.blogWatchCleanup = null;
    };

    loadArticles();
};

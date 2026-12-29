/*
 * Routeur par hash. L'adresse décide seule du parcours :
 *   vide ou #accueil            -> les deux portails
 *   #rh, #rh/cv...              -> parcours RH
 *   #technique, #technique/cv.. -> parcours technique
 */
const router = {
    journeys: {
        rh: 'Parcours RH',
        technique: 'Parcours technique'
    },

    // Les deux parcours partagent provisoirement les mêmes templates (étapes 3 et 4).
    pages: {
        accueil: { label: '', template: './templates/home.html' },
        cv: { label: 'CV', template: './templates/cv.html' },
        portfolio: { label: 'Portfolio', template: './templates/portefeuille.html' },
        veille: { label: 'Veille', template: './templates/blog.html' },
        contact: { label: 'Contact', template: './templates/contact.html' }
    },

    legacyRoutes: {
        '#maison': '#accueil',
        '#cv': '#rh/cv',
        '#portefeuille': '#rh/portfolio',
        '#blog': '#rh/veille',
        '#contact': '#rh/contact'
    },

    // Traversée d'un portail : 350 ms ici, puis 150 ms d'apparition de la page (refonte.css).
    traversalDuration: 350,
    traversalTimer: null,

    // Numéro de la dernière navigation : une réponse arrivée en retard est ignorée.
    navigationId: 0,

    init() {
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
        window.addEventListener('hashchange', () => this.navigate());
        window.addEventListener('pagehide', () => this.cancelTraversal());
        document.addEventListener('click', event => this.traverse(event));
        this.navigate();
    },

    parse(hash) {
        if (hash === '' || hash === '#accueil') {
            return {
                journey: 'accueil',
                page: 'accueil',
                template: './templates/accueil.html',
                title: 'Dilane ESSOH - Portfolio'
            };
        }

        const match = hash.match(/^#(rh|technique)(?:\/(cv|portfolio|veille|contact))?$/);
        if (!match) return null;

        const journey = match[1];
        const page = match[2] || 'accueil';
        const { label, template } = this.pages[page];
        const title = [label, this.journeys[journey]].filter(Boolean).join(' · ');
        return { journey, page, template, title: `${title} - Dilane ESSOH` };
    },

    address(journey, page) {
        return page === 'accueil' ? `#${journey}` : `#${journey}/${page}`;
    },

    // Les liens [data-page] restent dans le parcours en cours.
    updatePageLinks(root, journey) {
        const target = journey === 'accueil' ? 'rh' : journey;
        root.querySelectorAll('a[data-page]').forEach(link => {
            link.setAttribute('href', this.address(target, link.dataset.page));
        });
    },

    updateShell({ journey, page, title }) {
        document.documentElement.dataset.journey = journey;
        document.title = title;
        window.siteI18n?.apply(document.head);

        this.updatePageLinks(document, journey);
        document.querySelectorAll('.rf-nav a[data-page]').forEach(link => {
            if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });

        // Le sélecteur garde la page en cours : #rh/cv <-> #technique/cv.
        document.querySelectorAll('a[data-journey-link]').forEach(link => {
            const target = link.dataset.journeyLink;
            link.setAttribute('href', this.address(target, page));
            if (target === journey) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    },

    /*
     * Anime le clic simple sur un portail avant de suivre son lien.
     * Tout le reste garde le comportement natif et immédiat : Ctrl+clic, clic du milieu,
     * clavier (detail vaut 0), mouvement réduit, second clic pendant la traversée.
     */
    traverse(event) {
        const portal = event.target.closest?.('a[data-portal]');
        if (!portal || event.defaultPrevented || event.button !== 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const alreadyEntering = this.traversalTimer !== null;
        this.cancelTraversal();
        if (event.detail === 0 || alreadyEntering) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        event.preventDefault();
        portal.classList.add('is-entering');
        portal.closest('.rf-landing').classList.add('is-traversing');
        this.traversalTimer = setTimeout(() => {
            window.location.hash = portal.getAttribute('href');
        }, this.traversalDuration);
    },

    cancelTraversal() {
        clearTimeout(this.traversalTimer);
        this.traversalTimer = null;
        document.querySelectorAll('.is-entering, .is-traversing').forEach(element => {
            element.classList.remove('is-entering', 'is-traversing');
        });
    },

    async navigate() {
        clearTimeout(this.traversalTimer);
        this.traversalTimer = null;
        const navigationId = ++this.navigationId;
        const contentContainer = document.getElementById('app-content');

        let route = this.parse(window.location.hash);
        if (!route) {
            // replaceState : l'ancienne adresse ne piège pas le bouton Précédent.
            const target = this.legacyRoutes[window.location.hash] || '#rh';
            history.replaceState(history.state, '', target);
            route = this.parse(target);
        }

        this.updateShell(route);

        try {
            const response = await fetch(route.template);
            if (!response.ok) throw new Error(`${route.template} : ${response.status}`);
            const html = await response.text();
            if (navigationId !== this.navigationId) return;

            const doc = new DOMParser().parseFromString(html, 'text/html');
            const mainElement = doc.querySelector('main');
            contentContainer.innerHTML = (mainElement || doc.body).innerHTML;
            this.updatePageLinks(contentContainer, route.journey);

            contentContainer.classList.remove('fade-in');
            void contentContainer.offsetWidth;
            contentContainer.classList.add('fade-in');

            this.executeScripts(contentContainer);
            window.siteI18n?.apply(contentContainer);

            if (route.page === 'contact') {
                this.secureContactForm();
            }
        } catch (error) {
            if (navigationId !== this.navigationId) return;
            console.error('Erreur lors du chargement de la page:', error);
            contentContainer.innerHTML = `<p>${window.siteI18n?.t('Erreur lors du chargement de la page') || 'Erreur lors du chargement de la page'}</p>`;
        }

        window.scrollTo({ top: 0, behavior: 'instant' });
        // Au premier chargement, le focus reste au début du document.
        if (navigationId > 1) this.focusContent(contentContainer);
    },

    focusContent(container) {
        const target = container.querySelector('h1') || container;
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
    },

    executeScripts(container) {
        const scripts = container.querySelectorAll('script');
        scripts.forEach(script => {
            const newScript = document.createElement('script');
            if (script.src) {
                newScript.src = script.src;
            } else {
                newScript.textContent = script.textContent;
            }
            container.appendChild(newScript);
        });
    },

    secureContactForm() {
        const form = document.getElementById('contact-form');
        if (!form) return;

        const inputs = form.querySelectorAll('input, textarea');

        inputs.forEach(input => {
            input.addEventListener('input', (e) => {
                if (/[<>]/.test(e.target.value)) {
                    e.target.value = e.target.value.replace(/[<>]/g, '');
                    const originalBorder = input.style.borderColor;
                    input.style.borderColor = '#e74c3c';
                    setTimeout(() => input.style.borderColor = originalBorder, 1000);
                }
            });
        });

        form.addEventListener('submit', (e) => {
            inputs.forEach(input => {
                if (/[<>]/.test(input.value) || /javascript:/i.test(input.value)) {
                    e.preventDefault();
                    alert(window.siteI18n?.t('Pour des raisons de sécurité, le code et les balises HTML ne sont pas autorisés.') || 'Pour des raisons de sécurité, le code et les balises HTML ne sont pas autorisés.');
                }
            });
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    router.init();
});

/*
 * Routeur par hash. L'adresse décide seule du parcours :
 *   vide ou #accueil            -> les deux portails
 *   #rh, #rh/cv...              -> parcours RH
 *   #technique, #technique/cv.. -> parcours technique
 *   #technique/portfolio/xxx    -> portfolio technique, détail du projet xxx ouvert
 */
const router = {
    journeys: {
        rh: 'Parcours RH',
        technique: 'Parcours technique'
    },

    // Le parcours RH tient sur une seule page : #rh/cv ouvre sa section [data-section="cv"].
    rhTemplate: './templates/rh.html',

    // Pages du parcours technique. Les libellés servent aux deux parcours.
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

    // Traversée d'un portail : 300 ms ici, puis 150 ms d'apparition de la page (refonte.css).
    traversalDuration: 300,
    traversalTimer: null,

    // Numéro de la dernière navigation : une réponse arrivée en retard est ignorée.
    navigationId: 0,

    // Page demandée, et template réellement présent dans #app-content.
    route: null,
    loadedTemplate: null,

    // Section RH visible et distance de son bord au haut de l'écran.
    anchor: null,
    // Vrai tant que le visiteur n'a pas défilé depuis l'ouverture d'une section.
    settled: false,
    settledY: 0,
    settledSize: '',

    init() {
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
        window.addEventListener('hashchange', () => this.navigate());
        window.addEventListener('pagehide', () => this.cancelTraversal());
        document.addEventListener('click', event => this.traverse(event));
        document.addEventListener('click', event => this.reopenSection(event));
        window.addEventListener('scroll', () => this.followScroll(), { passive: true });
        // Veille chargée, langue ou largeur modifiée : la section affichée ne bouge pas.
        const resizeObserver = new ResizeObserver(() => this.holdSection());
        resizeObserver.observe(document.getElementById('app-content'));
        resizeObserver.observe(document.querySelector('.rf-header'));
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

        const project = hash.match(/^#technique\/portfolio\/([a-z0-9-]+)$/)?.[1];
        if (project) return { ...this.parse('#technique/portfolio'), project };

        const match = hash.match(/^#(rh|technique)(?:\/(cv|portfolio|veille|contact))?$/);
        if (!match) return null;

        const journey = match[1];
        const page = match[2] || 'accueil';
        const { label } = this.pages[page];
        const template = journey === 'rh' ? this.rhTemplate : this.pages[page].template;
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
            if (link.dataset.page === page) link.setAttribute('aria-current', journey === 'rh' ? 'location' : 'page');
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

    // Remplit les blocs [data-include] avec les <template> communs de index.html.
    fillIncludes(container) {
        container.querySelectorAll('[data-include]').forEach(element => {
            const template = document.getElementById(element.dataset.include);
            element.append(document.importNode(template.content, true));
        });
        container.querySelectorAll('.rf-cv').forEach(initCvMenu);
    },

    /* Page RH : sections --------------------------------------------------- */
    isRhPageShown() {
        return this.route?.journey === 'rh' && this.loadedTemplate === this.rhTemplate;
    },

    section(page) {
        return document.querySelector(`#app-content [data-section="${page}"]`);
    },

    openSection(page) {
        const headerHeight = document.querySelector('.rf-header').offsetHeight;
        document.documentElement.style.setProperty('--header-height', `${headerHeight}px`);
        if (page === 'accueil') window.scrollTo({ top: 0, behavior: 'instant' });
        else this.section(page).scrollIntoView({ block: 'start', behavior: 'instant' });
        this.settle(page);
        this.settled = true;
    },

    settle(page) {
        this.anchor = { page, top: this.section(page).getBoundingClientRect().top };
        this.settledY = window.scrollY;
        this.settledSize = this.contentSize();
    },

    contentSize() {
        const { offsetWidth, offsetHeight } = document.getElementById('app-content');
        return `${offsetWidth}x${offsetHeight}`;
    },

    visibleSection() {
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) return 'contact';
        const line = document.querySelector('.rf-header').offsetHeight + window.innerHeight * 0.3;
        const passed = Object.keys(this.pages).filter(page => this.section(page).getBoundingClientRect().top <= line);
        return passed.pop() || 'accueil';
    },

    // Le menu, le sélecteur et l'adresse suivent la lecture, sans nouvelle entrée d'historique.
    followScroll() {
        if (!this.isRhPageShown() || Math.abs(window.scrollY - this.settledY) < 2) return;
        // Un lien vient d'être suivi : navigate() va traiter la nouvelle adresse.
        if (window.location.hash !== this.address('rh', this.route.page)) return;

        // Défilement imposé par le navigateur (page raccourcie, téléphone tourné).
        if (this.contentSize() !== this.settledSize) {
            this.holdSection();
            return;
        }

        this.settled = false;
        const page = this.visibleSection();
        if (page !== this.route.page) {
            this.route = this.parse(this.address('rh', page));
            history.replaceState(history.state, '', this.address('rh', page));
            this.updateShell(this.route);
        }
        this.settle(page);
    },

    holdSection() {
        if (!this.isRhPageShown() || !this.anchor) return;
        if (this.settled) {
            this.openSection(this.anchor.page);
            return;
        }
        const { page, top } = this.anchor;
        const shift = this.section(page).getBoundingClientRect().top - top;
        if (Math.abs(shift) >= 1) window.scrollBy({ top: shift, behavior: 'instant' });
        this.settle(page);
    },

    // Un lien vers l'adresse déjà affichée ne déclenche pas hashchange.
    reopenSection(event) {
        const link = event.target.closest?.('a[href^="#rh"]');
        if (!link || event.defaultPrevented || event.button !== 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (!this.isRhPageShown() || link.getAttribute('href') !== window.location.hash) return;
        event.preventDefault();
        this.openSection(this.route.page);
        this.focusContent(this.section(this.route.page));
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

        const previousRoute = this.route;
        this.route = route;
        this.updateShell(route);
        portfolio.close();

        // Ouvrir ou fermer un détail ne recharge pas la liste des projets.
        const portfolioTemplate = this.pages.portfolio.template;
        if (route.template === portfolioTemplate && this.loadedTemplate === portfolioTemplate) {
            this.showProject(!previousRoute.project);
            return;
        }

        if (this.isRhPageShown()) {
            this.openSection(route.page);
            this.focusContent(this.section(route.page));
            return;
        }

        try {
            const response = await fetch(route.template);
            if (!response.ok) throw new Error(`${route.template} : ${response.status}`);
            const html = await response.text();
            if (navigationId !== this.navigationId) return;

            window.blogWatchCleanup?.();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const mainElement = doc.querySelector('main');
            contentContainer.innerHTML = (mainElement || doc.body).innerHTML;
            this.loadedTemplate = route.template;
            this.updatePageLinks(contentContainer, route.journey);
            this.fillIncludes(contentContainer);
            if (route.template === portfolioTemplate) portfolio.init(contentContainer);

            contentContainer.classList.remove('fade-in');
            void contentContainer.offsetWidth;
            contentContainer.classList.add('fade-in');

            this.executeScripts(contentContainer);
            window.siteI18n?.apply(contentContainer);

            this.secureContactForm();

            if (this.isRhPageShown()) {
                window.initRhPage(contentContainer);
                this.openSection(route.page);
                // Une section ouverte directement reçoit le focus, comme une ancre native.
                if (navigationId > 1 || route.page !== 'accueil') this.focusContent(this.section(route.page));
                return;
            }
        } catch (error) {
            if (navigationId !== this.navigationId) return;
            this.loadedTemplate = null;
            console.error('Erreur lors du chargement de la page:', error);
            const message = document.createElement('p');
            window.siteI18n.setText(message, 'Erreur lors du chargement de la page');
            contentContainer.replaceChildren(message);
        }

        window.scrollTo({ top: 0, behavior: 'instant' });
        if (route.project && this.loadedTemplate === portfolioTemplate) {
            this.showProject(false);
            return;
        }
        // Au premier chargement, le focus reste au début du document.
        if (navigationId > 1) this.focusContent(contentContainer);
    },

    // openedFromList : Précédent ramène à la liste, la croix peut donc faire de même.
    showProject(openedFromList) {
        const { project } = this.route;
        if (project && portfolio.open(project, openedFromList)) return;
        if (project) {
            // Projet inconnu : la liste s'affiche.
            this.route = this.parse('#technique/portfolio');
            history.replaceState(history.state, '', '#technique/portfolio');
        }
        if (!portfolio.focusLastProject()) this.focusContent(document.getElementById('app-content'));
    },

    focusContent(container) {
        const target = container.querySelector('h1, h2') || container;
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

    /*
     * Contrôle de saisie du formulaire de contact, dans les deux parcours.
     * Appelé après chaque chargement de page ; [data-secured] évite les écouteurs en double.
     * Un envoi refusé est annulé ici (preventDefault) : script.js ne transmet que le reste.
     */
    secureContactForm() {
        const form = document.getElementById('cyber-contact-form');
        if (!form || form.dataset.secured) return;
        form.dataset.secured = 'true';
        // Les messages s'affichent dans la page et dans sa langue, pas dans les bulles du navigateur.
        form.noValidate = true;

        const fields = [...form.querySelectorAll('[required]')];
        const emptyMessages = {
            name: 'Indiquez votre nom.',
            email: 'Indiquez votre adresse e-mail.',
            message: 'Écrivez votre message.'
        };

        const findError = field => {
            const value = field.value.trim();
            if (!value) return emptyMessages[field.name];
            if (/[<>]|javascript:/i.test(value)) return 'Pour des raisons de sécurité, le code et les balises HTML ne sont pas autorisés.';
            if (field.validity.typeMismatch) return 'Cette adresse e-mail n’est pas valide. Exemple : votre@email.com';
            return '';
        };

        const show = (field, message, invalid) => {
            window.siteI18n.setText(document.getElementById(`${field.id}-error`), message);
            if (invalid) field.setAttribute('aria-invalid', 'true');
            else field.removeAttribute('aria-invalid');
        };

        fields.forEach(field => {
            field.addEventListener('input', () => {
                if (/[<>]/.test(field.value)) {
                    const caret = field.selectionStart; // null pour un champ e-mail
                    const before = caret === null ? '' : field.value.slice(0, caret).replace(/[<>]/g, '');
                    field.value = field.value.replace(/[<>]/g, '');
                    if (caret !== null) field.setSelectionRange(before.length, before.length);
                    show(field, 'Les caractères < et > ne sont pas acceptés.', false);
                } else if (field.hasAttribute('aria-invalid')) {
                    show(field, '', false);
                }
            });
        });

        form.addEventListener('submit', event => {
            window.siteI18n.setText(form.querySelector('#contact-status'), '');
            fields.forEach(field => {
                const error = findError(field);
                show(field, error, Boolean(error));
            });
            const firstInvalid = fields.find(field => field.hasAttribute('aria-invalid'));
            if (!firstInvalid) return;
            event.preventDefault();
            firstInvalid.focus();
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    router.init();
});

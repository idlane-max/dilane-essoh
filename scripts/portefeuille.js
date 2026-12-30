/*
 * Portfolio technique : filtres et détails des projets.
 * Chaque détail est un <dialog id="projet-xxx">, ouvert par l'adresse #technique/portfolio/xxx.
 * Le navigateur gère Échap et garde le focus dans la fenêtre ; le routeur appelle init(), open() et close().
 */
const portfolio = {
    dialog: null,
    openedFromList: false,
    lastProject: null,

    init(container) {
        this.dialog = null;
        this.lastProject = null;
        container.querySelectorAll('.rf-dialog').forEach(dialog => {
            this.fillOverview(dialog, container.querySelector(`[data-project="${dialog.id.replace('projet-', '')}"]`));
            this.addLanguageSwitch(dialog);
            dialog.querySelector('.rf-dialog-close').addEventListener('click', () => dialog.close());
            // Clic sur le fond : la cible est le <dialog> lui-même, pas son contenu.
            dialog.addEventListener('click', event => {
                if (event.target === dialog) dialog.close();
            });
            dialog.addEventListener('close', () => this.leave(dialog));
        });
        this.initFilters(container);
    },

    // L'en-tête est inaccessible quand un détail est ouvert : FR / EN est repris dans la fenêtre.
    addLanguageSwitch(dialog) {
        const close = dialog.querySelector('.rf-dialog-close');
        const language = document.querySelector('.rf-header .rf-language').cloneNode(true);
        language.setAttribute('aria-label', 'Choisir la langue');
        const bar = document.createElement('div');
        bar.className = 'rf-dialog-bar';
        close.before(bar);
        close.autofocus = true;
        bar.append(language, close);
    },

    // Résumé, technologies et liens : copiés depuis la carte du projet.
    fillOverview(dialog, card) {
        const copy = selector => [...card.querySelectorAll(selector)].map(element => element.cloneNode(true));
        dialog.querySelector('h2').after(...copy('.rf-project-meta'));
        dialog.querySelector('[data-overview]').append(...copy('.rf-project-text, .rf-tags, [data-external]'));
    },

    // Les filtres portent sur les deux listes : projets mis en avant, puis autres projets.
    initFilters(container) {
        const buttons = [...container.querySelectorAll('[data-filter]')];
        const cards = [...container.querySelectorAll('[data-category]')];
        const featured = container.querySelector('.rf-featured');
        const othersTitle = container.querySelector('#projets-autres');
        const matches = (card, filter) => filter === 'all' || card.dataset.category === filter;

        buttons.forEach(button => {
            const count = document.createElement('span');
            count.textContent = cards.filter(card => matches(card, button.dataset.filter)).length;
            button.append(' ', count);
            button.addEventListener('click', () => {
                buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
                cards.forEach(card => { card.hidden = !matches(card, button.dataset.filter); });
                // Sans projet mis en avant, la première section disparaît et « Autres » n'a plus de sens.
                const noFeatured = !featured.querySelector(':scope > li:not([hidden])');
                featured.closest('section').hidden = noFeatured;
                window.siteI18n.setText(othersTitle, noFeatured ? 'Projets' : 'Autres projets');
            });
        });
    },

    open(project, openedFromList) {
        const dialog = document.getElementById(`projet-${project}`);
        if (!dialog) return false;
        this.dialog = dialog;
        this.openedFromList = openedFromList;
        this.lastProject = project;
        dialog.showModal();
        dialog.scrollTop = 0;
        return true;
    },

    // Fermeture par le routeur : l'adresse a déjà changé.
    close() {
        const dialog = this.dialog;
        this.dialog = null;
        dialog?.close();
    },

    // Fermeture par le visiteur (croix, Échap, fond) : l'adresse revient à la liste.
    leave(dialog) {
        if (dialog !== this.dialog) return;
        this.dialog = null;
        if (this.openedFromList) {
            history.back();
        } else {
            history.replaceState(history.state, '', '#technique/portfolio');
            router.navigate();
        }
    },

    focusLastProject() {
        const link = document.getElementById(`lien-${this.lastProject}`);
        link?.focus();
        return Boolean(link) && document.activeElement === link;
    }
};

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
            dialog.querySelector('.rf-dialog-close').addEventListener('click', () => dialog.close());
            // Clic sur le fond : la cible est le <dialog> lui-même, pas son contenu.
            dialog.addEventListener('click', event => {
                if (event.target === dialog) dialog.close();
            });
            dialog.addEventListener('close', () => this.leave(dialog));
        });
        this.initFilters(container.querySelector('[data-filterable]'));
    },

    // Résumé, technologies et liens : copiés depuis la carte du projet.
    fillOverview(dialog, card) {
        const copy = selector => [...card.querySelectorAll(selector)].map(element => element.cloneNode(true));
        dialog.querySelector('h2').after(...copy('.rf-project-meta'));
        dialog.querySelector('[data-overview]').append(...copy('.rf-project-text, .rf-tags, [data-external]'));
    },

    initFilters(section) {
        const buttons = [...section.querySelectorAll('[data-filter]')];
        const cards = [...section.querySelectorAll('.rf-projects > li')];
        const matches = (card, filter) => filter === 'all' || card.dataset.category === filter;

        buttons.forEach(button => {
            const count = document.createElement('span');
            count.textContent = cards.filter(card => matches(card, button.dataset.filter)).length;
            button.append(' ', count);
            button.addEventListener('click', () => {
                buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
                cards.forEach(card => { card.hidden = !matches(card, button.dataset.filter); });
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
        return Boolean(link);
    }
};

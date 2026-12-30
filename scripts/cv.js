/*
 * Choix du CV, commun aux deux parcours. Le contenu vient de <template id="choix-cv"> (index.html).
 * Le routeur appelle initCvMenu() après chaque chargement de page.
 */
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
}

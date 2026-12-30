document.addEventListener('DOMContentLoaded', () => {
    const t = value => window.siteI18n?.t(value) || value;
    const terminalBody = document.querySelector('.terminal-body');
    if (terminalBody) {
        const lines = [
            '$ whoami',
            'dilane-essoh',
            '$ cat focus.txt',
            '[security, networking, linux, cloud, infra]',
            '$ sudo nmap --target cyber',
            'Scanning.. 0.0.0.0/24',
            '[+] ' + t('Infrastructure & sécurité réseau'),
            '$ ls /projects',
            'bastion-ssh | wireguard | packet-tracer | linux-hardening'
        ];

        let lineIndex = 0;
        let charIndex = 0;
        let isDeleting = false;

        const typeLoop = () => {
            const currentLine = lines[lineIndex] || '';
            const content = terminalBody.innerHTML.replace(/<br>/g, '\n');
            if (!isDeleting) {
                charIndex++;
                if (charIndex >= currentLine.length + 1) {
                    isDeleting = true;
                    setTimeout(typeLoop, 700);
                    return;
                }
            } else {
                charIndex--;
                if (charIndex <= 0) {
                    isDeleting = false;
                    lineIndex = (lineIndex + 1) % lines.length;
                }
            }

            const visible = currentLine.slice(0, charIndex);
            terminalBody.innerHTML = visible
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\n/g, '<br>');

            const delay = isDeleting ? 25 : 60;
            setTimeout(typeLoop, delay);
        };

        setTimeout(typeLoop, 350);
    }
});

// Envoi du formulaire de contact. La saisie est contrôlée avant, par secureContactForm() (router.js).
document.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id !== 'cyber-contact-form' || event.defaultPrevented) return;
    event.preventDefault();
    if (form.dataset.sending) return;

    const status = form.querySelector('#contact-status');
    const submitButton = form.querySelector('.btn-submit');
    const setText = window.siteI18n.setText;
    const showStatus = (message, type) => {
        setText(status, message);
        status.classList.toggle('success', type === 'success');
        status.classList.toggle('error', type === 'error');
    };

    // aria-disabled plutôt que disabled : le bouton garde le focus pendant l'envoi.
    form.dataset.sending = 'true';
    submitButton.setAttribute('aria-disabled', 'true');
    setText(submitButton.querySelector('span'), 'Envoi en cours…');
    showStatus('');

    try {
        const response = await fetch(form.action, {
            method: 'POST',
            body: new FormData(form),
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) throw new Error(`Formspree : ${response.status}`);
        form.reset();
        showStatus('Message envoyé avec succès. Merci, je vous répondrai rapidement.', 'success');
    } catch (error) {
        console.warn('Envoi impossible :', error);
        showStatus('Erreur lors de l’envoi. Merci de réessayer ou de me contacter par e-mail.', 'error');
    } finally {
        delete form.dataset.sending;
        submitButton.removeAttribute('aria-disabled');
        setText(submitButton.querySelector('span'), 'Envoyer');
    }
});

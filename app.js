// Atalho para selecionar elementos HTML.
const $ = (selector) => document.querySelector(selector);

// Atualiza o ano no rodapé automaticamente.
$('#year').textContent = new Date().getFullYear();

// Abre e fecha o menu no celular.
const menu = $('#nav');
const menuButton = $('#menuToggle');

menuButton.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', isOpen);
});

// Fecha o menu depois que uma opção é selecionada.
menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
        menu.classList.remove('open');
    });
});

// Preenche a categoria da cotação ao clicar em um cartão de seguro.
document.querySelectorAll('[data-category]').forEach((card) => {
    card.addEventListener('click', () => {
        $('#category').value = card.dataset.category;
    });
});

// Exibe o aviso de privacidade enquanto ele não tiver sido reconhecido.
const cookieBanner = $('#cookieBanner');

if (!localStorage.getItem('germax-cookie-notice')) {
    cookieBanner.style.display = 'flex';
}

// Guarda a confirmação do aviso no navegador.
$('#cookieOk').addEventListener('click', () => {
    localStorage.setItem('germax-cookie-notice', 'accepted');
    cookieBanner.style.display = 'none';
});

// Envia a solicitação do formulário para o backend.
$('#quoteForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const feedback = $('#formFeedback');
    const button = form.querySelector('button');

    const data = Object.fromEntries(new FormData(form).entries());
    data.consent = form.consent.checked;

    button.disabled = true;
    button.textContent = 'Enviando...';
    feedback.className = 'form-feedback';
    feedback.textContent = '';

    try {
        const response = await fetch('/api/quotes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Não foi possível enviar.');
        }

        feedback.className = 'form-feedback success';
        feedback.textContent = `${result.message} Protocolo: #${result.id}`;
        form.reset();
    } catch (error) {
        feedback.className = 'form-feedback error';
        feedback.textContent = error.message;
    } finally {
        button.disabled = false;
        button.innerHTML = 'Enviar solicitação <span>→</span>';
    }
});

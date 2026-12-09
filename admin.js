// Atalho para selecionar elementos HTML.
const $ = (selector) => document.querySelector(selector);

// Guarda as cotações carregadas do servidor.
let quotes = [];

// Função central para fazer requisições à API.
async function api(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || 'Ocorreu um erro.');
    }

    return data;
}

// Mostra o painel depois que o administrador entra.
function showDashboard() {
    $('#loginPanel').hidden = true;
    $('#dashboard').hidden = false;
    loadQuotes();
}

// Confere se já existe uma sessão autenticada.
async function checkSession() {
    try {
        const session = await api('/api/session');

        if (session.authenticated) {
            showDashboard();
        }
    } catch (error) {
        console.error('Não foi possível verificar a sessão:', error);
    }
}

// Processa o formulário de login.
$('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const button = form.querySelector('button');
    const feedback = $('#loginFeedback');

    button.disabled = true;
    feedback.textContent = '';

    try {
        await api('/api/login', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });

        showDashboard();
    } catch (error) {
        feedback.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

// Encerra a sessão do administrador.
$('#logoutBtn').addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST' });
    $('#dashboard').hidden = true;
    $('#loginPanel').hidden = false;
    $('#loginForm').reset();
});

// Atualiza a lista ao pesquisar ou trocar o filtro.
$('#searchInput').addEventListener('input', render);
$('#statusFilter').addEventListener('change', loadQuotes);

// Busca as cotações salvas no banco de dados.
async function loadQuotes() {
    try {
        const status = encodeURIComponent($('#statusFilter').value);
        quotes = await api(`/api/quotes?status=${status}`);
        render();
    } catch (error) {
        if (error.message.includes('login')) {
            $('#dashboard').hidden = true;
            $('#loginPanel').hidden = false;
        }
    }
}

// Atualiza os indicadores e desenha as linhas da tabela.
function render() {
    const term = $('#searchInput').value.toLowerCase();

    const visibleQuotes = quotes.filter((quote) => {
        const content = [quote.name, quote.phone, quote.email, quote.category];
        return content.join(' ').toLowerCase().includes(term);
    });

    $('#totalCount').textContent = quotes.length;
    $('#newCount').textContent = quotes.filter((quote) => quote.status === 'Nova').length;
    $('#progressCount').textContent = quotes.filter((quote) => quote.status === 'Em atendimento').length;
    $('#doneCount').textContent = quotes.filter((quote) => quote.status === 'Concluída').length;

    const tableBody = $('#quoteRows');

    if (!visibleQuotes.length) {
        tableBody.innerHTML = '<tr><td colspan="6">Nenhuma cotação encontrada.</td></tr>';
        return;
    }

    tableBody.innerHTML = visibleQuotes.map((quote) => `
        <tr>
            <td>
                <strong>${escapeHTML(quote.name)}</strong>
                <small>${escapeHTML(quote.city || 'Cidade não informada')}</small>
            </td>
            <td>${escapeHTML(quote.category)}</td>
            <td>
                ${escapeHTML(quote.phone)}
                <small>${escapeHTML(quote.email || 'Sem e-mail')}</small>
            </td>
            <td>${new Date(quote.created_at.replace(' ', 'T') + 'Z').toLocaleDateString('pt-BR')}</td>
            <td>
                <select class="status-select" data-id="${quote.id}">
                    ${['Nova', 'Em atendimento', 'Concluída', 'Arquivada'].map((status) => `
                        <option ${quote.status === status ? 'selected' : ''}>${status}</option>
                    `).join('')}
                </select>
            </td>
            <td><button class="details-btn" data-detail="${quote.id}">Ver detalhes +</button></td>
        </tr>
        <tr class="detail-row" id="detail-${quote.id}" hidden>
            <td colspan="6">
                <b>Mensagem:</b> ${escapeHTML(quote.message || 'Nenhuma mensagem adicional.')}
                <br>
                <b>Recebida em:</b> ${escapeHTML(quote.created_at)}
            </td>
        </tr>
    `).join('');

    // Permite alterar o status de uma cotação.
    tableBody.querySelectorAll('.status-select').forEach((select) => {
        select.addEventListener('change', async () => {
            try {
                await api(`/api/quotes/${select.dataset.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status: select.value })
                });

                await loadQuotes();
            } catch (error) {
                alert(error.message);
            }
        });
    });

    // Mostra ou esconde os detalhes da cotação.
    tableBody.querySelectorAll('.details-btn').forEach((button) => {
        button.addEventListener('click', () => {
            const row = $(`#detail-${button.dataset.detail}`);
            row.hidden = !row.hidden;
            button.textContent = row.hidden ? 'Ver detalhes +' : 'Ocultar detalhes −';
        });
    });
}

// Escapa caracteres especiais para evitar inserir HTML enviado pelo visitante.
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}

// Inicia a verificação de sessão quando a página carrega.
checkSession();


// ==========================================
// 1. ELEMENTOS PRINCIPAIS
// ==========================================

const navigationLinks = document.querySelectorAll('.nav-link');
const views = document.querySelectorAll('.view');
const pageTitle = document.getElementById('page-title');

const demandModal = document.getElementById('demand-modal');
const demandForm = document.getElementById('demand-form');

const statusModal = document.getElementById('status-modal');
const statusForm = document.getElementById('status-form');

const historyModal = document.getElementById('history-modal');

const API_URL = '/api/demandas';

const pageTitles = {
    dashboard: 'Painel',
    demands: 'Demandas',
    reports: 'Relatórios'
};

const categories = [
    'Infraestrutura',
    'Tecnologia da informação',
    'Materiais',
    'Pessoal',
    'Organização de salas e horários'
];

const statuses = [
    'Aberta',
    'Em análise',
    'Em andamento',
    'Concluída',
    'Recusada'
];

let demands = [];


// ==========================================
// 2. NAVEGAÇÃO ENTRE AS TELAS
// ==========================================

function showView(viewName) {

    views.forEach(view => {
        const isActive = view.id === `view-${viewName}`;

        view.hidden = !isActive;
        view.classList.toggle('active', isActive);
    });

    navigationLinks.forEach(link => {
        link.classList.toggle(
            'active',
            link.dataset.view === viewName
        );
    });

    pageTitle.textContent = pageTitles[viewName] || 'Painel';
}

navigationLinks.forEach(link => {

    link.addEventListener('click', () => {
        showView(link.dataset.view);
    });

});

document.querySelectorAll('[data-go-to]').forEach(button => {

    button.addEventListener('click', () => {
        showView(button.dataset.goTo);
    });

});


// ==========================================
// 3. ABRIR E FECHAR MODAIS
// ==========================================

const openModalButton = document.getElementById('open-demand-modal');
const closeModalButton = document.getElementById('close-demand-modal');
const cancelModalButton = document.getElementById('cancel-demand');

function openDemandModal() {
    demandModal.hidden = false;
}

function closeDemandModal() {
    demandModal.hidden = true;
}

openModalButton.addEventListener('click', openDemandModal);

closeModalButton.addEventListener('click', closeDemandModal);

cancelModalButton.addEventListener('click', closeDemandModal);


// Fechar formulário clicando fora

demandModal.addEventListener('click', event => {

    if (event.target === demandModal) {
        closeDemandModal();
    }

});


// Fechar janelas utilizando ESC

document.addEventListener('keydown', event => {

    if (event.key === 'Escape') {
        closeDemandModal();
        closeStatusModal();
        closeHistoryModal();
    }

});


// ==========================================
// 4. FUNÇÕES AUXILIARES
// ==========================================

// Cria uma célula de tabela com texto seguro

function createCell(text) {

    const cell = document.createElement('td');

    cell.textContent = text ?? '—';

    return cell;
}


// Cria um botão de ação

function createActionButton(label, action, id, className) {

    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = label;
    button.className = `action-button ${className}`;

    button.dataset.action = action;
    button.dataset.id = id;

    return button;
}


// Cria uma situação visual

function createStatusBadge(status) {

    const badge = document.createElement('span');

    const statusClasses = {
        'Aberta': 'status-aberta',
        'Em análise': 'status-analise',
        'Em andamento': 'status-andamento',
        'Concluída': 'status-concluida',
        'Recusada': 'status-recusada'
    };

    badge.className = `status-badge ${statusClasses[status] || ''}`;
    badge.textContent = status;

    return badge;
}


// Cria um indicador visual de urgência

function createUrgencyBadge(urgency) {

    const badge = document.createElement('span');

    const urgencyClasses = {
        'Baixa': 'urgency-baixa',
        'Média': 'urgency-media',
        'Alta': 'urgency-alta'
    };

    badge.className = `urgency-badge ${urgencyClasses[urgency] || ''}`;
    badge.textContent = urgency;

    return badge;
}


// Formata a data para o padrão brasileiro

function formatDate(date) {

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return 'Data não disponível';
    }

    return new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short'
    }).format(parsedDate);

}


// ==========================================
// 5. EXIBIR DEMANDAS RECENTES
// ==========================================

function renderRecentDemands() {

    const tbody = document.getElementById('recent-demands-body');

    tbody.replaceChildren();

    const recentDemands = [...demands]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 5);

    if (recentDemands.length === 0) {

        const row = document.createElement('tr');
        const cell = createCell('Nenhuma demanda cadastrada.');

        cell.colSpan = 5;
        cell.className = 'empty-state';

        row.appendChild(cell);
        tbody.appendChild(row);

        return;
    }

    recentDemands.forEach(demand => {

        const row = document.createElement('tr');

        row.appendChild(createCell(`#${demand.id}`));
        row.appendChild(createCell(demand.descricao));
        row.appendChild(createCell(demand.categoria));

        const urgencyCell = document.createElement('td');
        urgencyCell.appendChild(createUrgencyBadge(demand.urgencia));

        row.appendChild(urgencyCell);

        const statusCell = document.createElement('td');
        statusCell.appendChild(createStatusBadge(demand.status));

        row.appendChild(statusCell);

        tbody.appendChild(row);

    });

}


// ==========================================
// 6. EXIBIR E GERENCIAR TODAS AS DEMANDAS
// ==========================================

function renderAllDemands() {

    const tbody = document.getElementById('all-demands-body');

    tbody.replaceChildren();

    const search = document.getElementById('search-demand')
        .value.trim().toLowerCase();

    const categoryFilter = document.getElementById('filter-category').value;

    const statusFilter = document.getElementById('filter-status').value;

    const filteredDemands = [...demands]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .filter(demand => {

            const matchesSearch = [
                demand.id,
                demand.descricao,
                demand.categoria,
                demand.local,
                demand.setorResponsavel
            ].some(value =>
                String(value ?? '').toLowerCase().includes(search)
            );

            const matchesCategory =
                !categoryFilter || demand.categoria === categoryFilter;

            const matchesStatus =
                !statusFilter || demand.status === statusFilter;

            return matchesSearch && matchesCategory && matchesStatus;

        });

    if (filteredDemands.length === 0) {

        const row = document.createElement('tr');
        const cell = createCell('Nenhuma demanda encontrada.');

        cell.colSpan = 8;
        cell.className = 'empty-state';

        row.appendChild(cell);
        tbody.appendChild(row);

        return;
    }

    filteredDemands.forEach(demand => {

        const row = document.createElement('tr');

        row.appendChild(createCell(`#${demand.id}`));
        row.appendChild(createCell(demand.descricao));
        row.appendChild(createCell(demand.categoria));
        row.appendChild(createCell(demand.local));

        // Nova coluna: setor responsável
        row.appendChild(createCell(demand.setorResponsavel));

        const urgencyCell = document.createElement('td');
        urgencyCell.appendChild(createUrgencyBadge(demand.urgencia));

        row.appendChild(urgencyCell);

        const statusCell = document.createElement('td');
        statusCell.appendChild(createStatusBadge(demand.status));

        row.appendChild(statusCell);

        // Botões de gerenciamento

        const actionsCell = document.createElement('td');
        const actionsContainer = document.createElement('div');

        actionsContainer.className = 'action-buttons';

        actionsContainer.appendChild(
            createActionButton(
                'Atualizar',
                'update',
                demand.id,
                'action-update'
            )
        );

        actionsContainer.appendChild(
            createActionButton(
                'Histórico',
                'history',
                demand.id,
                'action-history'
            )
        );

        actionsContainer.appendChild(
            createActionButton(
                'Excluir',
                'delete',
                demand.id,
                'action-delete'
            )
        );

        actionsCell.appendChild(actionsContainer);

        row.appendChild(actionsCell);

        tbody.appendChild(row);

    });

}


// ==========================================
// 7. ATUALIZAR INDICADORES DO PAINEL
// ==========================================

function updateDashboard() {

    document.getElementById('stat-total').textContent = demands.length;

    document.getElementById('stat-open').textContent =
        demands.filter(demand => demand.status === 'Aberta').length;

    document.getElementById('stat-progress').textContent =
        demands.filter(demand => demand.status === 'Em andamento').length;

    document.getElementById('stat-completed').textContent =
        demands.filter(demand => demand.status === 'Concluída').length;

}


// ==========================================
// 8. GERAR RELATÓRIOS
// ==========================================

function renderReports() {

    renderReportList(
        'report-categories',
        categories,
        demand => demand.categoria
    );

    renderReportList(
        'report-status',
        statuses,
        demand => demand.status
    );

}


function renderReportList(elementId, items, getValue) {

    const container = document.getElementById(elementId);

    container.replaceChildren();

    items.forEach(item => {

        const count = demands.filter(
            demand => getValue(demand) === item
        ).length;

        const percentage = demands.length > 0
            ? (count / demands.length) * 100
            : 0;

        const reportItem = document.createElement('div');
        reportItem.className = 'report-item';

        const info = document.createElement('div');
        info.className = 'report-item-info';

        const label = document.createElement('span');
        label.textContent = item;

        const quantity = document.createElement('strong');
        quantity.textContent = count;

        info.append(label, quantity);

        const bar = document.createElement('div');
        bar.className = 'report-bar';

        const fill = document.createElement('div');
        fill.className = 'report-bar-fill';

        fill.style.width = `${percentage}%`;

        bar.appendChild(fill);

        reportItem.append(info, bar);

        container.appendChild(reportItem);

    });

}


// ==========================================
// 9. ATUALIZAR TODA A INTERFACE
// ==========================================

function updateInterface() {

    updateDashboard();

    renderRecentDemands();

    renderAllDemands();

    renderReports();

}


// ==========================================
// 10. CONSULTAR DEMANDAS NO SERVIDOR
// ==========================================

async function loadDemands() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Erro ao consultar demandas.');
        }

        const result = await response.json();

        if (!Array.isArray(result)) {
            throw new Error('Formato inválido dos dados recebidos.');
        }

        demands = result;

        updateInterface();

    } catch (error) {

        console.error('Erro ao carregar demandas:', error);

        alert('Não foi possível carregar as demandas. Verifique o servidor.');

    }

}


// ==========================================
// 11. CADASTRAR NOVA DEMANDA
// ==========================================

demandForm.addEventListener('submit', async event => {

    event.preventDefault();

    const newDemand = {

        categoria: document.getElementById('category').value,

        local: document.getElementById('location').value,

        descricao: document.getElementById('description').value,

        setorResponsavel: document.getElementById('responsible-sector').value,

        urgencia: document.getElementById('urgency').value

    };

    try {

        const response = await fetch(API_URL, {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(newDemand)

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.mensagem || 'Erro ao cadastrar demanda.');
        }

        alert(result.mensagem);

        demandForm.reset();

        closeDemandModal();

        await loadDemands();

    } catch (error) {

        console.error('Erro ao cadastrar demanda:', error);

        alert(error.message || 'Não foi possível cadastrar a demanda.');

    }

});


// ==========================================
// 12. FILTROS DAS DEMANDAS
// ==========================================

document.getElementById('search-demand')
    .addEventListener('input', renderAllDemands);

document.getElementById('filter-category')
    .addEventListener('change', renderAllDemands);

document.getElementById('filter-status')
    .addEventListener('change', renderAllDemands);


// ==========================================
// 13. ABRIR MODAL DE ATUALIZAÇÃO
// ==========================================

function openStatusModal(id) {

    const demand = demands.find(item => item.id === Number(id));

    if (!demand) {
        alert('Demanda não encontrada.');
        return;
    }

    statusForm.reset();

    document.getElementById('status-demand-id').value = demand.id;

    document.getElementById('status-select').value = '';

    document.getElementById('rejection-group').hidden = true;

    document.getElementById('rejection-justification').required = false;

    document.getElementById('status-observation-group').hidden = false;

    statusModal.hidden = false;

}


// Exibir justificativa quando a situação for Recusada

document.getElementById('status-select').addEventListener('change', event => {

    const isRejected = event.target.value === 'Recusada';

    const rejectionGroup = document.getElementById('rejection-group');

    const observationGroup = document.getElementById('status-observation-group');

    rejectionGroup.hidden = !isRejected;

    document.getElementById('rejection-justification').required = isRejected;

    observationGroup.hidden = isRejected;

});


// Fechar modal de atualização

function closeStatusModal() {

    statusModal.hidden = true;

    statusForm.reset();

    document.getElementById('rejection-group').hidden = true;

    document.getElementById('rejection-justification').required = false;

    document.getElementById('status-observation-group').hidden = false;

}

document.getElementById('close-status-modal')
    .addEventListener('click', closeStatusModal);

document.getElementById('cancel-status')
    .addEventListener('click', closeStatusModal);

statusModal.addEventListener('click', event => {

    if (event.target === statusModal) {
        closeStatusModal();
    }

});


// ==========================================
// 14. SALVAR ATUALIZAÇÃO DA SITUAÇÃO
// ==========================================

statusForm.addEventListener('submit', async event => {

    event.preventDefault();

    const id = Number(document.getElementById('status-demand-id').value);

    const status = document.getElementById('status-select').value;

    const demand = demands.find(item => item.id === id);

    if (!demand) {
        alert('Demanda não encontrada.');
        return;
    }

    if (demand.status === status) {
        alert('A demanda já possui essa situação.');
        return;
    }

    const justification =
        document.getElementById('rejection-justification').value.trim();

    const observation =
        document.getElementById('status-observation').value.trim();

    const updateData = {
        status,
        justificativa: justification,
        observacao: observation
    };

    try {

        const response = await fetch(`${API_URL}/${id}/status`, {

            method: 'PATCH',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(updateData)

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.mensagem || 'Erro ao atualizar situação.');
        }

        alert(result.mensagem);

        closeStatusModal();

        await loadDemands();

    } catch (error) {

        console.error('Erro ao atualizar situação:', error);

        alert(error.message || 'Não foi possível atualizar a situação.');

    }

});


// ==========================================
// 15. CONSULTAR HISTÓRICO
// ==========================================

function openHistoryModal(id) {

    const demand = demands.find(item => item.id === Number(id));

    if (!demand) {
        alert('Demanda não encontrada.');
        return;
    }

    const title = document.getElementById('history-demand-title');

    const container = document.getElementById('history-content');

    title.textContent = `Demanda #${demand.id} — ${demand.descricao}`;

    container.replaceChildren();

    const history = Array.isArray(demand.historico)
        ? [...demand.historico].reverse()
        : [];

    if (history.length === 0) {

        const empty = document.createElement('p');

        empty.className = 'empty-state';

        empty.textContent = 'Nenhum registro de histórico disponível.';

        container.appendChild(empty);

    } else {

        history.forEach(record => {

            const item = document.createElement('div');

            item.className = 'history-item';

            const date = document.createElement('span');

            date.className = 'history-date';

            date.textContent = formatDate(record.data);

            const status = document.createElement('strong');

            status.className = 'history-status';

            status.textContent = record.statusAnterior
                ? `${record.statusAnterior} → ${record.status}`
                : record.status;

            const observation = document.createElement('p');

            observation.className = 'history-observation';

            observation.textContent = record.observacao || 'Sem observações.';

            item.append(date, status, observation);

            container.appendChild(item);

        });

    }

    historyModal.hidden = false;

}


// Fechar histórico

function closeHistoryModal() {

    historyModal.hidden = true;

}

document.getElementById('close-history-modal')
    .addEventListener('click', closeHistoryModal);

document.getElementById('finish-history')
    .addEventListener('click', closeHistoryModal);

historyModal.addEventListener('click', event => {

    if (event.target === historyModal) {
        closeHistoryModal();
    }

});


// ==========================================
// 16. EXCLUIR DEMANDA
// ==========================================

async function deleteDemand(id) {

    const demand = demands.find(item => item.id === Number(id));

    if (!demand) {
        alert('Demanda não encontrada.');
        return;
    }

    const confirmed = confirm(
        `Tem certeza de que deseja excluir a demanda #${demand.id}?\n\n` +
        'Essa ação removerá permanentemente a solicitação e seu histórico.'
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {

            method: 'DELETE'

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.mensagem || 'Erro ao excluir demanda.');
        }

        alert(result.mensagem);

        await loadDemands();

    } catch (error) {

        console.error('Erro ao excluir demanda:', error);

        alert(error.message || 'Não foi possível excluir a demanda.');

    }

}


// ==========================================
// 17. EVENTOS DOS BOTÕES DE GERENCIAMENTO
// ==========================================

document.getElementById('all-demands-body')
    .addEventListener('click', event => {

        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const action = button.dataset.action;

        const id = Number(button.dataset.id);

        if (action === 'update') {
            openStatusModal(id);
        }

        if (action === 'history') {
            openHistoryModal(id);
        }

        if (action === 'delete') {
            deleteDemand(id);
        }

    });


// ==========================================
// 18. CARREGAMENTO INICIAL
// ==========================================

loadDemands();

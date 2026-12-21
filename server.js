
const express = require('express');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = 3000;

// Caminho do arquivo de armazenamento
const DATA_FILE = path.join(__dirname, 'data', 'demandas.json');

// Categorias permitidas
const CATEGORIAS = [
    'Infraestrutura',
    'Tecnologia da informação',
    'Materiais',
    'Pessoal',
    'Organização de salas e horários'
];

// Urgências permitidas
const URGENCIAS = ['Baixa', 'Média', 'Alta'];

// Situações permitidas
const STATUS = [
    'Aberta',
    'Em análise',
    'Em andamento',
    'Concluída',
    'Recusada'
];

// Configurações do Express
app.use(express.json());

// ==========================================
// 1. FUNÇÕES DE ARMAZENAMENTO
// ==========================================

// Lê as demandas do arquivo JSON
async function carregarDemandas() {
    const conteudo = await fs.readFile(DATA_FILE, 'utf8');
    const demandas = JSON.parse(conteudo);

    if (!Array.isArray(demandas)) {
        throw new Error('Formato inválido no arquivo de demandas.');
    }

    return demandas;
}

// Salva as demandas no arquivo JSON
async function salvarDemandas(demandas) {
    await fs.writeFile(
        DATA_FILE,
        JSON.stringify(demandas, null, 2),
        'utf8'
    );
}

// ==========================================
// 2. VERIFICAR O FUNCIONAMENTO DO SERVIDOR
// ==========================================

app.get('/api/status', (req, res) => {
    res.json({
        mensagem: 'Servidor funcionando corretamente!'
    });
});

// ==========================================
// 3. CONSULTAR TODAS AS DEMANDAS
// ==========================================

app.get('/api/demandas', async (req, res) => {
    try {
        const demandas = await carregarDemandas();

        res.json(demandas);

    } catch (erro) {
        console.error('Erro ao consultar demandas:', erro);

        res.status(500).json({
            mensagem: 'Não foi possível consultar as demandas.'
        });
    }
});

// ==========================================
// 4. CONSULTAR UMA DEMANDA ESPECÍFICA
// ==========================================

app.get('/api/demandas/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'Identificador inválido.'
            });
        }

        const demandas = await carregarDemandas();

        const demanda = demandas.find(item => item.id === id);

        if (!demanda) {
            return res.status(404).json({
                mensagem: 'Demanda não encontrada.'
            });
        }

        res.json(demanda);

    } catch (erro) {
        console.error('Erro ao consultar demanda:', erro);

        res.status(500).json({
            mensagem: 'Não foi possível consultar a demanda.'
        });
    }
});

// ==========================================
// 5. CADASTRAR UMA NOVA DEMANDA
// ==========================================

app.post('/api/demandas', async (req, res) => {
    try {
        const {
            categoria,
            local,
            descricao,
            urgencia,
            setorResponsavel
        } = req.body || {};

        // Verifica os campos obrigatórios
        if (
            !categoria ||
            !local?.trim() ||
            !descricao?.trim() ||
            !urgencia ||
            !setorResponsavel?.trim()
        ) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos obrigatórios.'
            });
        }

        // Valida a categoria
        if (!CATEGORIAS.includes(categoria)) {
            return res.status(400).json({
                mensagem: 'Categoria inválida.'
            });
        }

        // Valida a urgência
        if (!URGENCIAS.includes(urgencia)) {
            return res.status(400).json({
                mensagem: 'Nível de urgência inválido.'
            });
        }

        const demandas = await carregarDemandas();

        // Gera um identificador para a nova demanda
        const novoId = demandas.length > 0
            ? Math.max(...demandas.map(item => Number(item.id) || 0)) + 1
            : 1;

        const dataAtual = new Date().toISOString();

        const novaDemanda = {
            id: novoId,
            categoria,
            local: local.trim(),
            descricao: descricao.trim(),
            urgencia,
            setorResponsavel: setorResponsavel.trim(),
            status: 'Aberta',
            dataCriacao: dataAtual,
            dataAtualizacao: dataAtual,

            historico: [
                {
                    data: dataAtual,
                    status: 'Aberta',
                    observacao: 'Demanda cadastrada.'
                }
            ]
        };

        demandas.push(novaDemanda);

        await salvarDemandas(demandas);

        res.status(201).json({
            mensagem: 'Demanda cadastrada com sucesso!',
            demanda: novaDemanda
        });

    } catch (erro) {
        console.error('Erro ao cadastrar demanda:', erro);

        res.status(500).json({
            mensagem: 'Não foi possível cadastrar a demanda.'
        });
    }
});

// ==========================================
// 6. ATUALIZAR A SITUAÇÃO DE UMA DEMANDA
// ==========================================

app.patch('/api/demandas/:id/status', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'Identificador inválido.'
            });
        }

        const {
            status,
            justificativa,
            observacao
        } = req.body || {};

        // Verifica se a situação é permitida
        if (!STATUS.includes(status)) {
            return res.status(400).json({
                mensagem: 'Situação inválida.'
            });
        }

        // Exige justificativa para demandas recusadas
        if (
            status === 'Recusada' &&
            !justificativa?.trim()
        ) {
            return res.status(400).json({
                mensagem: 'Informe a justificativa da recusa.'
            });
        }

        const demandas = await carregarDemandas();

        const demanda = demandas.find(item => item.id === id);

        if (!demanda) {
            return res.status(404).json({
                mensagem: 'Demanda não encontrada.'
            });
        }

        // Impede registrar novamente a mesma situação
        if (demanda.status === status) {
            return res.status(400).json({
                mensagem: 'A demanda já possui essa situação.'
            });
        }

        const dataAtual = new Date().toISOString();
        const statusAnterior = demanda.status;

        // Prepara a descrição da alteração
        let descricaoHistorico;

        if (status === 'Recusada') {
            descricaoHistorico =
                `Justificativa da recusa: ${justificativa.trim()}`;
        } else {
            descricaoHistorico =
                observacao?.trim() ||
                `Situação alterada de ${statusAnterior} para ${status}.`;
        }

        // Atualiza a situação atual
        demanda.status = status;
        demanda.dataAtualizacao = dataAtual;

        // Garante que o histórico seja uma lista
        if (!Array.isArray(demanda.historico)) {
            demanda.historico = [];
        }

        // Registra a alteração no histórico
        demanda.historico.push({
            data: dataAtual,
            statusAnterior,
            status,
            observacao: descricaoHistorico
        });

        await salvarDemandas(demandas);

        res.json({
            mensagem: 'Situação atualizada com sucesso!',
            demanda
        });

    } catch (erro) {
        console.error('Erro ao atualizar situação:', erro);

        res.status(500).json({
            mensagem: 'Não foi possível atualizar a situação.'
        });
    }
});

// ==========================================
// 7. EXCLUIR UMA DEMANDA
// ==========================================

app.delete('/api/demandas/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'Identificador inválido.'
            });
        }

        const demandas = await carregarDemandas();

        const indice = demandas.findIndex(item => item.id === id);

        if (indice === -1) {
            return res.status(404).json({
                mensagem: 'Demanda não encontrada.'
            });
        }

        // Remove a demanda da lista
        const [demandaRemovida] = demandas.splice(indice, 1);

        // Salva a lista atualizada
        await salvarDemandas(demandas);

        res.json({
            mensagem: 'Demanda excluída com sucesso!',
            demanda: demandaRemovida
        });

    } catch (erro) {
        console.error('Erro ao excluir demanda:', erro);

        res.status(500).json({
            mensagem: 'Não foi possível excluir a demanda.'
        });
    }
});

// ==========================================
// 8. DISPONIBILIZAR O FRONT-END
// ==========================================

app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// 9. INICIAR O SERVIDOR
// ==========================================

app.listen(PORT, () => {
    console.log(`Servidor iniciado em http://localhost:${PORT}`);
});

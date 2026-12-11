const express = require('express');
const { listar } = require('../db');
const { gerarConteudo, extrairJson } = require('../gemini');
const { resumir, despesasPorCategoria } = require('../calculos');
const { TIPOS, CATEGORIAS } = require('../constantes');

const router = express.Router();

// Rota temporaria de teste da integracao (Etapa 5 do enunciado)
router.get('/teste', async (req, res) => {
  try {
    const resposta = await gerarConteudo('Explique em poucas palavras o que é educação financeira.');
    res.json({ resposta });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Falha ao consultar o Gemini' });
  }
});

// Endpoint 1 - classificacao (nao grava nada no Firestore)
router.post('/classificar', async (req, res) => {
  const { descricao } = req.body;
  if (typeof descricao !== 'string' || !descricao.trim()) {
    return res.status(400).json({ erro: 'descricao é obrigatória' });
  }

  const prompt = `Você é um assistente especializado em organização financeira pessoal.

Analise a descrição fornecida e identifique:
- tipo: RECEITA ou DESPESA
- valor: número (use ponto como separador decimal)
- categoria: uma entre ${CATEGORIAS.join(', ')}
- descricao: descrição resumida

Retorne exclusivamente um JSON válido com as chaves "tipo", "valor", "categoria" e "descricao",
sem Markdown e sem explicações.

Descrição:
${descricao}`;

  let resultado;
  try {
    resultado = extrairJson(await gerarConteudo(prompt, { json: true }));
  } catch (erro) {
    console.error(erro);
    return res.status(502).json({ erro: 'Falha ao interpretar a resposta do Gemini' });
  }

  // Valida a resposta do modelo antes de devolver
  const tipo = String(resultado.tipo || '').toUpperCase();
  const categoria = String(resultado.categoria || '').toUpperCase();
  const valor = Number(resultado.valor);
  if (!TIPOS.includes(tipo) || !CATEGORIAS.includes(categoria) || !Number.isFinite(valor) || valor <= 0) {
    return res.status(502).json({ erro: 'O Gemini retornou dados inválidos', retorno: resultado });
  }

  res.json({
    tipo,
    valor,
    categoria,
    descricao: String(resultado.descricao || descricao).trim()
  });
});

// Endpoint 2 - analise do periodo (calculos no backend, Gemini so interpreta)
router.get('/analisar', async (req, res) => {
  const mes = Number(req.query.mes);
  const ano = Number(req.query.ano);
  if (!Number.isInteger(mes) || mes < 1 || mes > 12 || !Number.isInteger(ano) || ano < 2000) {
    return res.status(400).json({ erro: 'Informe mes (1-12) e ano válidos. Ex: ?mes=12&ano=2026' });
  }

  const movs = await listar({ mes, ano });
  if (movs.length === 0) {
    return res.status(404).json({ erro: 'Nenhuma movimentação encontrada no período' });
  }

  const dadosConsolidados = {
    periodo: `${String(mes).padStart(2, '0')}/${ano}`,
    ...resumir(movs),
    despesasPorCategoria: despesasPorCategoria(movs)
  };

  const prompt = `Você é um consultor de finanças pessoais. Com base APENAS nos dados consolidados abaixo
(já calculados, não recalcule nem invente valores), produza uma análise em português contendo:
principais categorias de despesas, gastos relevantes, comparação entre receitas e despesas
e sugestões de organização financeira.

Dados:
${JSON.stringify(dadosConsolidados, null, 2)}

Retorne exclusivamente um JSON válido, sem Markdown, no formato:
{"analise": "texto da análise", "recomendacoes": ["recomendação 1", "recomendação 2"]}`;

  try {
    const resultado = extrairJson(await gerarConteudo(prompt, { json: true }));
    res.json({
      analise: String(resultado.analise || ''),
      recomendacoes: Array.isArray(resultado.recomendacoes) ? resultado.recomendacoes : []
    });
  } catch (erro) {
    console.error(erro);
    res.status(502).json({ erro: 'Falha ao gerar análise com o Gemini' });
  }
});

module.exports = router;

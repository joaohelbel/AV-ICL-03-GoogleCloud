const express = require('express');
const { colecao, listar } = require('../db');
const { TIPOS, CATEGORIAS } = require('../constantes');

const router = express.Router();

function validar(body) {
  const erros = [];
  const descricao = typeof body.descricao === 'string' ? body.descricao.trim() : '';
  const tipo = String(body.tipo || '').toUpperCase();
  const categoria = String(body.categoria || '').toUpperCase();
  const valor = Number(body.valor);
  const data = body.data;

  if (!descricao) erros.push('descricao é obrigatória');
  if (!TIPOS.includes(tipo)) erros.push(`tipo deve ser ${TIPOS.join(' ou ')}`);
  if (!Number.isFinite(valor) || valor <= 0) erros.push('valor deve ser um número maior que zero');
  if (!CATEGORIAS.includes(categoria)) erros.push(`categoria deve ser uma de: ${CATEGORIAS.join(', ')}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '') || isNaN(new Date(data))) {
    erros.push('data deve estar no formato YYYY-MM-DD');
  }

  return { erros, dados: { descricao, tipo, valor, categoria, data } };
}

router.post('/', async (req, res) => {
  const body = { data: new Date().toISOString().slice(0, 10), ...req.body }; // data padrao: hoje
  const { erros, dados } = validar(body);
  if (erros.length) return res.status(400).json({ erros });

  const ref = await colecao.add(dados);
  res.status(201).json({ id: ref.id, ...dados });
});

router.get('/', async (req, res) => {
  const { mes, ano, tipo } = req.query;
  let movs = await listar({ mes, ano });
  if (tipo) movs = movs.filter((m) => m.tipo === String(tipo).toUpperCase());
  movs.sort((a, b) => b.data.localeCompare(a.data));
  res.json(movs);
});

router.get('/:id', async (req, res) => {
  const doc = await colecao.doc(req.params.id).get();
  if (!doc.exists) return res.status(404).json({ erro: 'Movimentação não encontrada' });
  res.json({ id: doc.id, ...doc.data() });
});

router.put('/:id', async (req, res) => {
  const ref = colecao.doc(req.params.id);
  if (!(await ref.get()).exists) return res.status(404).json({ erro: 'Movimentação não encontrada' });

  const { erros, dados } = validar(req.body);
  if (erros.length) return res.status(400).json({ erros });

  await ref.set(dados);
  res.json({ id: ref.id, ...dados });
});

router.delete('/:id', async (req, res) => {
  const ref = colecao.doc(req.params.id);
  if (!(await ref.get()).exists) return res.status(404).json({ erro: 'Movimentação não encontrada' });

  await ref.delete();
  res.status(204).send();
});

module.exports = router;

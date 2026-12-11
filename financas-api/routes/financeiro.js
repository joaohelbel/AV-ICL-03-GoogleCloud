const express = require('express');
const { listar } = require('../db');
const { resumir, despesasPorCategoria } = require('../calculos');

const router = express.Router();

router.get('/saldo', async (req, res) => {
  const { saldo } = resumir(await listar());
  res.json({ saldo });
});

router.get('/resumo', async (req, res) => {
  const { receitas, despesas } = resumir(await listar());
  res.json({ totalReceitas: receitas, totalDespesas: despesas });
});

router.get('/categorias', async (req, res) => {
  res.json(despesasPorCategoria(await listar()));
});

module.exports = router;

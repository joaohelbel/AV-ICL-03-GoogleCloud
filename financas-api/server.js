require('dotenv').config();
const express = require('express');

const app = express();
app.use(express.json());

app.get('/', (req, res) => res.json({ status: 'ok', servico: 'financas-api' }));

app.use('/api/movimentacoes', require('./routes/movimentacoes'));
app.use('/api/financeiro', require('./routes/financeiro'));
app.use('/api/ia', require('./routes/ia'));

// Tratamento de erro generico (Express 5 captura erros de handlers async)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));

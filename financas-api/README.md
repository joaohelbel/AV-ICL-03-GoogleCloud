# Finanças API

API REST de gerenciamento de receitas e despesas pessoais.
Stack: Node.js 22 + Express, Firebase Firestore, Google Gemini (`@google/genai`) e Google Cloud Run.

**URL pública (Cloud Run):** `COLE_AQUI_A_URL_DO_SERVICO`

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/movimentacoes` | Cadastrar movimentação |
| GET | `/api/movimentacoes` | Listar (filtros opcionais: `mes`, `ano`, `tipo`) |
| GET | `/api/movimentacoes/:id` | Consultar uma |
| PUT | `/api/movimentacoes/:id` | Atualizar |
| DELETE | `/api/movimentacoes/:id` | Excluir |
| GET | `/api/financeiro/saldo` | Saldo (receitas - despesas) |
| GET | `/api/financeiro/resumo` | Total de receitas e despesas |
| GET | `/api/financeiro/categorias` | Despesas agrupadas por categoria |
| POST | `/api/ia/classificar` | Gemini classifica texto livre (não grava) |
| GET | `/api/ia/analisar?mes=12&ano=2026` | Gemini analisa o período |
| GET | `/api/ia/teste` | Teste simples da integração com Gemini |

Movimentação: `{ descricao, tipo (RECEITA|DESPESA), valor, categoria, data (YYYY-MM-DD) }`.
Categorias: ALIMENTACAO, TRANSPORTE, MORADIA, SAUDE, EDUCACAO, LAZER, SALARIO, INVESTIMENTOS, OUTROS.

Os cálculos (saldo, totais, agrupamento) são feitos no backend (`calculos.js`).
O Gemini só recebe os dados já consolidados e interpreta.

## Exemplos

```bash
# cadastrar
curl -X POST $URL/api/movimentacoes -H "Content-Type: application/json" \
  -d '{"descricao":"Salário","tipo":"RECEITA","valor":5000,"categoria":"SALARIO","data":"2026-12-05"}'

# classificar com IA
curl -X POST $URL/api/ia/classificar -H "Content-Type: application/json" \
  -d '{"descricao":"Paguei 120 reais em uma pizzaria"}'

# analisar
curl "$URL/api/ia/analisar?mes=12&ano=2026"
```

## Rodando local

```bash
npm install
cp .env.example .env        # preencha GEMINI_API_KEY
gcloud auth application-default login   # credencial para o Firestore
export GOOGLE_CLOUD_PROJECT=SEU_PROJECT_ID
npm run dev
```

## Deploy no Cloud Run

```bash
PROJECT_ID=SEU_PROJECT_ID
REGION=southamerica-east1

# 1. Firestore (modo nativo) criado no projeto, e APIs habilitadas
gcloud services enable run.googleapis.com firestore.googleapis.com secretmanager.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

# 2. Chave do Gemini no Secret Manager
printf "SUA_CHAVE" | gcloud secrets create GEMINI_API_KEY --data-file=-

# 3. Permissões da service account padrão do Cloud Run
SA=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")-compute@developer.gserviceaccount.com
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$SA" --role="roles/datastore.user"
gcloud secrets add-iam-policy-binding GEMINI_API_KEY --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"

# 4. Deploy
gcloud run deploy financas-api --source . --region $REGION --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-2.5-flash \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
```

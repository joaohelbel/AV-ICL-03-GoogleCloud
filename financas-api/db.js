const admin = require('firebase-admin');

// No Cloud Run usa a service account do servico (Application Default Credentials).
// Local: `gcloud auth application-default login` ou GOOGLE_APPLICATION_CREDENTIALS.
if (!admin.apps.length) admin.initializeApp();

const colecao = admin.firestore().collection('movimentacoes');

// Datas sao guardadas como string "YYYY-MM-DD", entao comparar texto funciona como comparar datas.
async function listar({ mes, ano } = {}) {
  let query = colecao;
  if (mes && ano) {
    const mm = String(mes).padStart(2, '0');
    query = query.where('data', '>=', `${ano}-${mm}-01`).where('data', '<=', `${ano}-${mm}-31`);
  }
  const snap = await query.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

module.exports = { colecao, listar };

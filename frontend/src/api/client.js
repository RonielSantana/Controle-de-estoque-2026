// Base da API. Em dev fica vazio (proxy do Vite). Em produção, defina VITE_API_URL.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, mensagem, erros = {}) {
    super(mensagem);
    this.status = status;
    this.erros = erros;
  }
}

async function requisicao(caminho, { method = 'GET', body } = {}) {
  const opcoes = { method, headers: { Accept: 'application/json' } };
  if (body instanceof FormData) {
    opcoes.body = body; // o navegador define o boundary do multipart
  } else if (body !== undefined) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(body);
  }

  let resposta;
  try {
    resposta = await fetch(`${BASE}/api${caminho}`, opcoes);
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique se o backend está rodando.');
  }

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new ApiError(resposta.status, dados.mensagem || 'Erro inesperado.', dados.erros);
  return dados;
}

export const urlImagem = (nome) => (nome ? `${BASE}/uploads/${encodeURIComponent(nome)}` : null);

const qs = (busca) => (busca ? `?busca=${encodeURIComponent(busca)}` : '');

export const api = {
  fornecedores: {
    listar: (busca) => requisicao(`/fornecedores${qs(busca)}`),
    obter: (id) => requisicao(`/fornecedores/${id}`),
    criar: (dados) => requisicao('/fornecedores', { method: 'POST', body: dados }),
    atualizar: (id, dados) => requisicao(`/fornecedores/${id}`, { method: 'PUT', body: dados }),
    remover: (id) => requisicao(`/fornecedores/${id}`, { method: 'DELETE' }),
    produtos: (id) => requisicao(`/fornecedores/${id}/produtos`),
  },
  produtos: {
    categorias: () => requisicao('/produtos/categorias'),
    listar: (busca) => requisicao(`/produtos${qs(busca)}`),
    obter: (id) => requisicao(`/produtos/${id}`),
    criar: (form) => requisicao('/produtos', { method: 'POST', body: form }),
    atualizar: (id, form) => requisicao(`/produtos/${id}`, { method: 'PUT', body: form }),
    remover: (id) => requisicao(`/produtos/${id}`, { method: 'DELETE' }),
    fornecedores: (id) => requisicao(`/produtos/${id}/fornecedores`),
    associar: (id, fornecedorId) =>
      requisicao(`/produtos/${id}/fornecedores`, { method: 'POST', body: { fornecedor_id: fornecedorId } }),
    desassociar: (id, fornecedorId) =>
      requisicao(`/produtos/${id}/fornecedores/${fornecedorId}`, { method: 'DELETE' }),
  },
};

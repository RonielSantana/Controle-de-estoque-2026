const db = require('../db');
const { HttpError, idParam } = require('../middlewares/erros');
const produtos = require('./produtoController');
const fornecedores = require('./fornecedorController');

const MSG = {
  associado: 'Fornecedor associado com sucesso ao produto!',
  jaAssociado: 'Fornecedor já está associado a este produto!',
  desassociado: 'Fornecedor desassociado com sucesso!',
  naoAssociado: 'Este fornecedor não está associado ao produto.',
};

function exigirProduto(id) {
  if (!produtos.buscarPorId(id)) throw new HttpError(404, produtos.MSG.naoEncontrado);
}
function exigirFornecedor(id) {
  if (!fornecedores.buscarPorId(id)) throw new HttpError(404, fornecedores.MSG.naoEncontrado);
}

/** GET /produtos/:produtoId/fornecedores */
function fornecedoresDoProduto(req, res) {
  const produtoId = idParam(req.params.produtoId);
  exigirProduto(produtoId);
  const rows = db
    .prepare(
      `SELECT f.id, f.nome_empresa, f.cnpj, f.email, f.telefone, pf.criado_em AS associado_em
       FROM produto_fornecedor pf JOIN fornecedores f ON f.id = pf.fornecedor_id
       WHERE pf.produto_id = ? ORDER BY f.nome_empresa COLLATE NOCASE`
    )
    .all(produtoId);
  res.json(rows);
}

/** GET /fornecedores/:fornecedorId/produtos */
function produtosDoFornecedor(req, res) {
  const fornecedorId = idParam(req.params.fornecedorId);
  exigirFornecedor(fornecedorId);
  const rows = db
    .prepare(
      `SELECT p.id, p.nome, p.codigo_barras, p.categoria, p.quantidade, pf.criado_em AS associado_em
       FROM produto_fornecedor pf JOIN produtos p ON p.id = pf.produto_id
       WHERE pf.fornecedor_id = ? ORDER BY p.nome COLLATE NOCASE`
    )
    .all(fornecedorId);
  res.json(rows);
}

/** POST /produtos/:produtoId/fornecedores  body: { fornecedor_id } */
function associar(req, res) {
  const produtoId = idParam(req.params.produtoId);
  exigirProduto(produtoId);
  if (req.body?.fornecedor_id == null || req.body.fornecedor_id === '') {
    throw new HttpError(400, 'Dados inválidos.', { fornecedor_id: 'Selecione um fornecedor.' });
  }
  const fornecedorId = idParam(req.body.fornecedor_id);
  exigirFornecedor(fornecedorId);

  const info = db
    .prepare('INSERT OR IGNORE INTO produto_fornecedor (produto_id, fornecedor_id) VALUES (?, ?)')
    .run(produtoId, fornecedorId);
  if (!info.changes) throw new HttpError(409, MSG.jaAssociado);
  res.status(201).json({ mensagem: MSG.associado });
}

/** DELETE /produtos/:produtoId/fornecedores/:fornecedorId */
function desassociar(req, res) {
  const produtoId = idParam(req.params.produtoId);
  const fornecedorId = idParam(req.params.fornecedorId);
  const info = db
    .prepare('DELETE FROM produto_fornecedor WHERE produto_id = ? AND fornecedor_id = ?')
    .run(produtoId, fornecedorId);
  if (!info.changes) throw new HttpError(404, MSG.naoAssociado);
  res.json({ mensagem: MSG.desassociado });
}

module.exports = { fornecedoresDoProduto, produtosDoFornecedor, associar, desassociar, MSG };

const db = require('../db');
const { validarProduto, CATEGORIAS } = require('../validators/produto');
const { HttpError, idParam } = require('../middlewares/erros');
const { removerArquivo } = require('../middlewares/upload');

const MSG = {
  criado: 'Produto cadastrado com sucesso!',
  duplicado: 'Produto com este código de barras já está cadastrado!',
  atualizado: 'Produto atualizado com sucesso!',
  removido: 'Produto removido com sucesso!',
  naoEncontrado: 'Produto não encontrado.',
};

const buscarPorId = (id) => db.prepare('SELECT * FROM produtos WHERE id = ?').get(id);
const codigoEmUso = (codigo, ignorarId = 0) =>
  codigo && db.prepare('SELECT id FROM produtos WHERE codigo_barras = ? AND id <> ?').get(codigo, ignorarId);

/** Valida; se falhar, descarta a imagem recém-enviada para não deixar lixo no disco. */
function validarOuFalhar(req, ignorarId) {
  const { dados, erros } = validarProduto(req.body);
  if (Object.keys(erros).length) {
    removerArquivo(req.file?.filename);
    throw new HttpError(400, 'Dados inválidos.', erros);
  }
  if (codigoEmUso(dados.codigo_barras, ignorarId)) {
    removerArquivo(req.file?.filename);
    throw new HttpError(409, MSG.duplicado, { codigo_barras: MSG.duplicado });
  }
  return dados;
}

function listar(req, res) {
  const busca = String(req.query.busca || '').trim();
  const sql = `SELECT p.*, (SELECT COUNT(*) FROM produto_fornecedor pf WHERE pf.produto_id = p.id) AS total_fornecedores
               FROM produtos p
               ${busca ? 'WHERE p.nome LIKE ? OR p.codigo_barras LIKE ? OR p.categoria LIKE ?' : ''}
               ORDER BY p.nome COLLATE NOCASE`;
  const termo = `%${busca}%`;
  res.json(db.prepare(sql).all(...(busca ? [termo, termo, termo] : [])));
}

function categorias(req, res) {
  res.json(CATEGORIAS);
}

function obter(req, res) {
  const p = buscarPorId(idParam(req.params.id));
  if (!p) throw new HttpError(404, MSG.naoEncontrado);
  res.json(p);
}

function criar(req, res) {
  const dados = validarOuFalhar(req, 0);
  const info = db
    .prepare(
      `INSERT INTO produtos (nome, codigo_barras, descricao, quantidade, preco, categoria, data_validade, imagem)
       VALUES (@nome, @codigo_barras, @descricao, @quantidade, @preco, @categoria, @data_validade, @imagem)`
    )
    .run({ ...dados, imagem: req.file?.filename ?? null });
  res.status(201).json({ mensagem: MSG.criado, produto: buscarPorId(info.lastInsertRowid) });
}

function atualizar(req, res) {
  const id = idParam(req.params.id);
  const atual = buscarPorId(id);
  if (!atual) {
    removerArquivo(req.file?.filename);
    throw new HttpError(404, MSG.naoEncontrado);
  }
  const dados = validarOuFalhar(req, id);

  let imagem = atual.imagem;
  if (req.file) imagem = req.file.filename;
  else if (String(req.body.remover_imagem) === 'true') imagem = null;

  db.prepare(
    `UPDATE produtos SET nome=@nome, codigo_barras=@codigo_barras, descricao=@descricao, quantidade=@quantidade,
       preco=@preco, categoria=@categoria, data_validade=@data_validade, imagem=@imagem, atualizado_em=datetime('now')
     WHERE id=@id`
  ).run({ ...dados, imagem, id });

  if (atual.imagem && atual.imagem !== imagem) removerArquivo(atual.imagem);
  res.json({ mensagem: MSG.atualizado, produto: buscarPorId(id) });
}

function remover(req, res) {
  const id = idParam(req.params.id);
  const atual = buscarPorId(id);
  if (!atual) throw new HttpError(404, MSG.naoEncontrado);
  db.prepare('DELETE FROM produtos WHERE id = ?').run(id);
  removerArquivo(atual.imagem);
  res.json({ mensagem: MSG.removido });
}

module.exports = { listar, categorias, obter, criar, atualizar, remover, buscarPorId, MSG };

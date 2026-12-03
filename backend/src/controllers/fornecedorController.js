const db = require('../db');
const { validarFornecedor } = require('../validators/fornecedor');
const { HttpError, idParam } = require('../middlewares/erros');

const MSG = {
  criado: 'Fornecedor cadastrado com sucesso!',
  duplicado: 'Fornecedor com esse CNPJ já está cadastrado!',
  atualizado: 'Fornecedor atualizado com sucesso!',
  removido: 'Fornecedor removido com sucesso!',
  naoEncontrado: 'Fornecedor não encontrado.',
};

const buscarPorId = (id) => db.prepare('SELECT * FROM fornecedores WHERE id = ?').get(id);
const cnpjEmUso = (cnpj, ignorarId = 0) =>
  db.prepare('SELECT id FROM fornecedores WHERE cnpj = ? AND id <> ?').get(cnpj, ignorarId);

function listar(req, res) {
  const busca = String(req.query.busca || '').trim();
  if (busca) {
    const termo = `%${busca}%`;
    const digitos = busca.replace(/\D/g, '');
    const rows = db
      .prepare(
        `SELECT * FROM fornecedores
         WHERE nome_empresa LIKE ? OR contato_principal LIKE ? ${digitos ? 'OR cnpj LIKE ?' : ''}
         ORDER BY nome_empresa COLLATE NOCASE`
      )
      .all(...(digitos ? [termo, termo, `%${digitos}%`] : [termo, termo]));
    return res.json(rows);
  }
  res.json(db.prepare('SELECT * FROM fornecedores ORDER BY nome_empresa COLLATE NOCASE').all());
}

function obter(req, res) {
  const f = buscarPorId(idParam(req.params.id));
  if (!f) throw new HttpError(404, MSG.naoEncontrado);
  res.json(f);
}

function criar(req, res) {
  const { dados, erros } = validarFornecedor(req.body);
  if (Object.keys(erros).length) throw new HttpError(400, 'Dados inválidos.', erros);
  if (cnpjEmUso(dados.cnpj)) throw new HttpError(409, MSG.duplicado, { cnpj: MSG.duplicado });

  const info = db
    .prepare(
      `INSERT INTO fornecedores (nome_empresa, cnpj, endereco, telefone, email, contato_principal)
       VALUES (@nome_empresa, @cnpj, @endereco, @telefone, @email, @contato_principal)`
    )
    .run(dados);
  res.status(201).json({ mensagem: MSG.criado, fornecedor: buscarPorId(info.lastInsertRowid) });
}

function atualizar(req, res) {
  const id = idParam(req.params.id);
  if (!buscarPorId(id)) throw new HttpError(404, MSG.naoEncontrado);

  const { dados, erros } = validarFornecedor(req.body);
  if (Object.keys(erros).length) throw new HttpError(400, 'Dados inválidos.', erros);
  if (cnpjEmUso(dados.cnpj, id)) throw new HttpError(409, MSG.duplicado, { cnpj: MSG.duplicado });

  db.prepare(
    `UPDATE fornecedores SET nome_empresa=@nome_empresa, cnpj=@cnpj, endereco=@endereco, telefone=@telefone,
       email=@email, contato_principal=@contato_principal, atualizado_em=datetime('now')
     WHERE id=@id`
  ).run({ ...dados, id });
  res.json({ mensagem: MSG.atualizado, fornecedor: buscarPorId(id) });
}

function remover(req, res) {
  const info = db.prepare('DELETE FROM fornecedores WHERE id = ?').run(idParam(req.params.id));
  if (!info.changes) throw new HttpError(404, MSG.naoEncontrado);
  res.json({ mensagem: MSG.removido });
}

module.exports = { listar, obter, criar, atualizar, remover, buscarPorId, MSG };

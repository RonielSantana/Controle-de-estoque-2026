const multer = require('multer');

class HttpError extends Error {
  constructor(status, mensagem, erros) {
    super(mensagem);
    this.status = status;
    this.erros = erros;
  }
}

/** Converte :id da rota em inteiro positivo ou lança 400. */
function idParam(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador inválido.');
  return id;
}

function naoEncontrado(req, res) {
  res.status(404).json({ mensagem: 'Rota não encontrada.' });
}

// eslint-disable-next-line no-unused-vars
function tratadorErros(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ mensagem: err.message, ...(err.erros && { erros: err.erros }) });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'A imagem deve ter no máximo 2 MB.' : 'Falha no envio da imagem.';
    return res.status(400).json({ mensagem: 'Dados inválidos.', erros: { imagem: msg } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ mensagem: 'JSON malformado.' });
  }
  // Não vaza stack trace nem detalhes internos para o cliente
  console.error(err);
  res.status(500).json({ mensagem: 'Erro interno do servidor.' });
}

module.exports = { HttpError, idParam, naoEncontrado, tratadorErros };

const { somenteDigitos, texto, cnpjValido, emailValido, telefoneValido } = require('./comum');

/**
 * Normaliza e valida o payload de fornecedor.
 * Retorna { dados, erros } — erros é um objeto { campo: mensagem }.
 */
function validarFornecedor(body = {}) {
  const dados = {
    nome_empresa: texto(body.nome_empresa),
    cnpj: somenteDigitos(body.cnpj),
    endereco: texto(body.endereco),
    telefone: somenteDigitos(body.telefone),
    email: texto(body.email).toLowerCase(),
    contato_principal: texto(body.contato_principal),
  };
  const erros = {};

  if (!dados.nome_empresa) erros.nome_empresa = 'Nome da empresa é obrigatório.';
  else if (dados.nome_empresa.length > 150) erros.nome_empresa = 'Máximo de 150 caracteres.';

  if (!dados.cnpj) erros.cnpj = 'CNPJ é obrigatório.';
  else if (!cnpjValido(dados.cnpj)) erros.cnpj = 'CNPJ inválido.';

  if (!dados.endereco) erros.endereco = 'Endereço é obrigatório.';
  else if (dados.endereco.length < 10) erros.endereco = 'Informe o endereço completo.';
  else if (dados.endereco.length > 300) erros.endereco = 'Máximo de 300 caracteres.';

  if (!dados.telefone) erros.telefone = 'Telefone é obrigatório.';
  else if (!telefoneValido(dados.telefone)) erros.telefone = 'Telefone inválido. Use DDD + número.';

  if (!dados.email) erros.email = 'E-mail é obrigatório.';
  else if (!emailValido(dados.email)) erros.email = 'E-mail inválido.';

  if (!dados.contato_principal) erros.contato_principal = 'Contato principal é obrigatório.';
  else if (dados.contato_principal.length > 120) erros.contato_principal = 'Máximo de 120 caracteres.';

  return { dados, erros };
}

module.exports = { validarFornecedor };

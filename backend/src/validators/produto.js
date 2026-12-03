const { somenteDigitos, texto, dataValida } = require('./comum');

const CATEGORIAS = ['Eletrônicos', 'Alimentos', 'Vestuário', 'Limpeza', 'Higiene', 'Papelaria', 'Ferramentas'];

/**
 * Normaliza e valida o payload de produto (vem de multipart/form-data, então tudo chega como string).
 * Categoria "Outro" exige o campo categoria_outro, que passa a ser a categoria gravada.
 */
function validarProduto(body = {}) {
  const erros = {};
  const codigoBruto = texto(body.codigo_barras);
  const qtdBruta = texto(body.quantidade);
  const precoBruto = texto(body.preco).replace(',', '.');
  const validade = texto(body.data_validade);
  const categoriaSel = texto(body.categoria);
  const categoriaOutro = texto(body.categoria_outro);

  const dados = {
    nome: texto(body.nome),
    codigo_barras: codigoBruto ? somenteDigitos(codigoBruto) : null,
    descricao: texto(body.descricao),
    quantidade: qtdBruta === '' ? 0 : Number(qtdBruta),
    preco: precoBruto === '' ? null : Number(precoBruto),
    categoria: categoriaSel === 'Outro' ? categoriaOutro : categoriaSel,
    data_validade: validade || null,
  };

  if (!dados.nome) erros.nome = 'Nome do produto é obrigatório.';
  else if (dados.nome.length > 150) erros.nome = 'Máximo de 150 caracteres.';

  if (codigoBruto) {
    if (!/^\d+$/.test(codigoBruto)) erros.codigo_barras = 'O código de barras deve conter apenas números.';
    else if (dados.codigo_barras.length < 8 || dados.codigo_barras.length > 14)
      erros.codigo_barras = 'O código de barras deve ter entre 8 e 14 dígitos.';
  }

  if (!dados.descricao) erros.descricao = 'Descrição é obrigatória.';
  else if (dados.descricao.length > 1000) erros.descricao = 'Máximo de 1000 caracteres.';

  if (!Number.isInteger(dados.quantidade) || dados.quantidade < 0)
    erros.quantidade = 'Quantidade deve ser um número inteiro maior ou igual a zero.';

  if (dados.preco !== null && (!Number.isFinite(dados.preco) || dados.preco < 0))
    erros.preco = 'Preço deve ser um valor maior ou igual a zero.';
  else if (dados.preco !== null) dados.preco = Math.round(dados.preco * 100) / 100;

  if (!categoriaSel) erros.categoria = 'Categoria é obrigatória.';
  else if (categoriaSel === 'Outro' && !categoriaOutro) erros.categoria_outro = 'Especifique a categoria.';
  else if (categoriaSel !== 'Outro' && !CATEGORIAS.includes(categoriaSel)) erros.categoria = 'Categoria inválida.';
  else if (dados.categoria.length > 60) erros.categoria_outro = 'Máximo de 60 caracteres.';

  if (dados.data_validade && !dataValida(dados.data_validade)) erros.data_validade = 'Data de validade inválida.';

  return { dados, erros };
}

module.exports = { validarProduto, CATEGORIAS };

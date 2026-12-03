const { Router } = require('express');
const fornecedor = require('../controllers/fornecedorController');
const produto = require('../controllers/produtoController');
const associacao = require('../controllers/associacaoController');
const { upload, conferirAssinatura } = require('../middlewares/upload');

const r = Router();
const comImagem = [upload.single('imagem'), conferirAssinatura];

// Fornecedores
r.get('/fornecedores', fornecedor.listar);
r.get('/fornecedores/:id', fornecedor.obter);
r.post('/fornecedores', fornecedor.criar);
r.put('/fornecedores/:id', fornecedor.atualizar);
r.delete('/fornecedores/:id', fornecedor.remover);

// Produtos (multipart/form-data por causa da imagem; JSON também é aceito)
r.get('/produtos/categorias', produto.categorias);
r.get('/produtos', produto.listar);
r.get('/produtos/:id', produto.obter);
r.post('/produtos', ...comImagem, produto.criar);
r.put('/produtos/:id', ...comImagem, produto.atualizar);
r.delete('/produtos/:id', produto.remover);

// Associação Produto ⇄ Fornecedor (muitos-para-muitos)
r.get('/produtos/:produtoId/fornecedores', associacao.fornecedoresDoProduto);
r.post('/produtos/:produtoId/fornecedores', associacao.associar);
r.delete('/produtos/:produtoId/fornecedores/:fornecedorId', associacao.desassociar);
r.get('/fornecedores/:fornecedorId/produtos', associacao.produtosDoFornecedor);

module.exports = r;

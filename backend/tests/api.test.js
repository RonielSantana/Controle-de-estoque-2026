// Cenários BDD da apostila convertidos em testes automatizados.
// Rodar com: npm test   (usa banco em memória e pasta de upload temporária)
const { test, describe, before } = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const path = require('path');
const fs = require('fs');

process.env.DB_PATH = ':memory:';
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'estoque-up-'));

const request = require('supertest');
const app = require('../src/app');

const fornecedorValido = {
  nome_empresa: 'Distribuidora Alfa Ltda',
  cnpj: '11.222.333/0001-81',
  endereco: 'Rua das Flores, 100, Centro, Luziânia - GO',
  telefone: '(61) 3333-4444',
  email: 'contato@alfa.com.br',
  contato_principal: 'Maria Souza',
};

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('Feature: Cadastro de Fornecedor', () => {
  test('1º cenário: cadastra fornecedor com sucesso', async () => {
    const res = await request(app).post('/api/fornecedores').send(fornecedorValido);
    assert.equal(res.status, 201);
    assert.equal(res.body.mensagem, 'Fornecedor cadastrado com sucesso!');
    assert.equal(res.body.fornecedor.cnpj, '11222333000181');
  });

  test('2º cenário: bloqueia CNPJ já existente (mesmo com outra máscara)', async () => {
    const res = await request(app)
      .post('/api/fornecedores')
      .send({ ...fornecedorValido, cnpj: '11222333000181', nome_empresa: 'Outra' });
    assert.equal(res.status, 409);
    assert.equal(res.body.mensagem, 'Fornecedor com esse CNPJ já está cadastrado!');
  });

  test('3º cenário: rejeita campos inválidos com erro por campo', async () => {
    const res = await request(app)
      .post('/api/fornecedores')
      .send({ nome_empresa: '', cnpj: '11.111.111/1111-11', email: 'x@', telefone: '123' });
    assert.equal(res.status, 400);
    for (const campo of ['nome_empresa', 'cnpj', 'endereco', 'telefone', 'email', 'contato_principal']) {
      assert.ok(res.body.erros[campo], `esperava erro em ${campo}`);
    }
  });

  test('CRUD: lista, atualiza e busca', async () => {
    const lista = await request(app).get('/api/fornecedores?busca=alfa');
    assert.equal(lista.body.length, 1);
    const id = lista.body[0].id;
    const upd = await request(app)
      .put(`/api/fornecedores/${id}`)
      .send({ ...fornecedorValido, telefone: '61988887777' });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.fornecedor.telefone, '61988887777');
    assert.equal((await request(app).get('/api/fornecedores/999')).status, 404);
    assert.equal((await request(app).get('/api/fornecedores/abc')).status, 400);
  });
});

describe('Feature: Cadastro de Produtos', () => {
  test('1º cenário: cadastra produto com sucesso (com imagem)', async () => {
    const res = await request(app)
      .post('/api/produtos')
      .field('nome', 'Arroz Tipo 1 5kg')
      .field('codigo_barras', '7891234567895')
      .field('descricao', 'Pacote de arroz agulhinha')
      .field('quantidade', '40')
      .field('preco', '27,90')
      .field('categoria', 'Alimentos')
      .field('data_validade', '2027-06-30')
      .attach('imagem', PNG_1PX, { filename: 'arroz.png', contentType: 'image/png' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.mensagem, 'Produto cadastrado com sucesso!');
    assert.equal(res.body.produto.preco, 27.9);
    assert.match(res.body.produto.imagem, /^[0-9a-f-]{36}\.png$/);
  });

  test('2º cenário: bloqueia código de barras já existente', async () => {
    const res = await request(app)
      .post('/api/produtos')
      .send({ nome: 'Outro', codigo_barras: '7891234567895', descricao: 'x', categoria: 'Alimentos' });
    assert.equal(res.status, 409);
    assert.equal(res.body.mensagem, 'Produto com este código de barras já está cadastrado!');
  });

  test('3º cenário: rejeita campos inválidos com erro por campo', async () => {
    const res = await request(app)
      .post('/api/produtos')
      .send({ nome: '', codigo_barras: '12ab', descricao: '', quantidade: '-1', categoria: '', data_validade: '2027-02-30' });
    assert.equal(res.status, 400);
    for (const campo of ['nome', 'codigo_barras', 'descricao', 'quantidade', 'categoria', 'data_validade']) {
      assert.ok(res.body.erros[campo], `esperava erro em ${campo}`);
    }
  });

  test('categoria "Outro" exige especificação', async () => {
    const semOutro = await request(app)
      .post('/api/produtos')
      .send({ nome: 'Vela', descricao: 'Vela aromática', categoria: 'Outro' });
    assert.equal(semOutro.status, 400);
    assert.ok(semOutro.body.erros.categoria_outro);
    const ok = await request(app)
      .post('/api/produtos')
      .send({ nome: 'Vela', descricao: 'Vela aromática', categoria: 'Outro', categoria_outro: 'Decoração' });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.produto.categoria, 'Decoração');
    assert.equal(ok.body.produto.codigo_barras, null);
  });

  test('rejeita arquivo que finge ser imagem', async () => {
    const res = await request(app)
      .post('/api/produtos')
      .field('nome', 'Teste')
      .field('descricao', 'Teste')
      .field('categoria', 'Alimentos')
      .attach('imagem', Buffer.from('<script>alert(1)</script>'), { filename: 'x.png', contentType: 'image/png' });
    assert.equal(res.status, 400);
    assert.ok(res.body.erros.imagem);
  });
});

describe('Feature: Associação de Fornecedor a Produto', () => {
  let produtoId, fornecedorId;
  before(async () => {
    produtoId = (await request(app).get('/api/produtos?busca=Arroz')).body[0].id;
    fornecedorId = (await request(app).get('/api/fornecedores')).body[0].id;
  });

  test('1º cenário: associa fornecedor com sucesso', async () => {
    const res = await request(app).post(`/api/produtos/${produtoId}/fornecedores`).send({ fornecedor_id: fornecedorId });
    assert.equal(res.status, 201);
    assert.equal(res.body.mensagem, 'Fornecedor associado com sucesso ao produto!');
  });

  test('2º cenário: bloqueia associação repetida', async () => {
    const res = await request(app).post(`/api/produtos/${produtoId}/fornecedores`).send({ fornecedor_id: fornecedorId });
    assert.equal(res.status, 409);
    assert.equal(res.body.mensagem, 'Fornecedor já está associado a este produto!');
  });

  test('consulta nos dois sentidos', async () => {
    const f = await request(app).get(`/api/produtos/${produtoId}/fornecedores`);
    assert.equal(f.body.length, 1);
    const p = await request(app).get(`/api/fornecedores/${fornecedorId}/produtos`);
    assert.equal(p.body[0].id, produtoId);
  });

  test('3º cenário: desassocia fornecedor', async () => {
    const res = await request(app).delete(`/api/produtos/${produtoId}/fornecedores/${fornecedorId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.mensagem, 'Fornecedor desassociado com sucesso!');
    assert.equal((await request(app).delete(`/api/produtos/${produtoId}/fornecedores/${fornecedorId}`)).status, 404);
  });

  test('excluir fornecedor remove associações em cascata', async () => {
    await request(app).post(`/api/produtos/${produtoId}/fornecedores`).send({ fornecedor_id: fornecedorId });
    await request(app).delete(`/api/fornecedores/${fornecedorId}`);
    const f = await request(app).get(`/api/produtos/${produtoId}/fornecedores`);
    assert.equal(f.body.length, 0);
  });
});

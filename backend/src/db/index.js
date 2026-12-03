const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'estoque.db');

if (DB_PATH !== ':memory:') {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const db = new Database(DB_PATH);

// Integridade referencial e melhor concorrência de leitura
db.pragma('foreign_keys = ON');
if (DB_PATH !== ':memory:') db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS fornecedores (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    nome_empresa       TEXT    NOT NULL,
    cnpj               TEXT    NOT NULL UNIQUE,      -- somente dígitos
    endereco           TEXT    NOT NULL,
    telefone           TEXT    NOT NULL,             -- somente dígitos
    email              TEXT    NOT NULL,
    contato_principal  TEXT    NOT NULL,
    criado_em          TEXT    NOT NULL DEFAULT (datetime('now')),
    atualizado_em      TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS produtos (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT    NOT NULL,
    codigo_barras   TEXT    UNIQUE,                  -- opcional, mas único quando informado
    descricao       TEXT    NOT NULL,
    quantidade      INTEGER NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
    preco           REAL    CHECK (preco IS NULL OR preco >= 0),
    categoria       TEXT    NOT NULL,
    data_validade   TEXT,                            -- YYYY-MM-DD
    imagem          TEXT,                            -- nome do arquivo em /uploads
    criado_em       TEXT    NOT NULL DEFAULT (datetime('now')),
    atualizado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS produto_fornecedor (
    produto_id     INTEGER NOT NULL REFERENCES produtos(id)     ON DELETE CASCADE,
    fornecedor_id  INTEGER NOT NULL REFERENCES fornecedores(id) ON DELETE CASCADE,
    criado_em      TEXT    NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (produto_id, fornecedor_id)
  );

  CREATE INDEX IF NOT EXISTS idx_pf_fornecedor ON produto_fornecedor(fornecedor_id);
`);

module.exports = db;

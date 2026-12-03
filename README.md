FACULDADE GRAN (https://faculdade.grancursosonline.com.br/)

Projeto Disciplina Projeto Integrador

# Sistema de Controle de Estoque — Full Stack

Cadastro de **Fornecedores** e **Produtos** e a **associação** muitos-para-muitos entre eles, conforme as histórias de usuário da Fase 1.

| Camada   | Tecnologia                                      |
|----------|-------------------------------------------------|
| Backend  | Node.js + Express 5 + SQLite (`better-sqlite3`) |
| Frontend | React 19 + Vite + React Router                  |
| Testes   | `node:test` + Supertest e coleção do Insomnia     |

```
.
├── backend/
│   ├── src/
│   │   ├── app.js                 # configuração do Express (helmet, cors, rotas)
│   │   ├── server.js              # sobe o servidor na porta 3000
│   │   ├── db/index.js            # conexão e schema SQLite
│   │   ├── controllers/           # produto, fornecedor, associação
│   │   ├── validators/            # regras de validação (CNPJ, telefone, e-mail…)
│   │   ├── middlewares/           # upload de imagem e tratamento de erros
│   │   └── routes/index.js
│   ├── tests/api.test.js          # cenários BDD da apostila automatizados
│   └── insomnia.json              # coleção pronta para importar no Insomnia
└── frontend/
    └── src/
        ├── api/client.js          # cliente HTTP da API
        ├── components/            # Campo, Cabeçalho, Toast, Confirmação
        ├── pages/                 # telas de produto, fornecedor e associação
        └── utils/                 # máscaras e validações
```

## Como rodar

Pré-requisito: Node.js 20 LTS ou superior.

```bash
# Terminal 1 — backend (http://localhost:3000)
cd backend
npm install
npm run dev

# Terminal 2 — frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

O Vite repassa `/api` e `/uploads` para o backend, então não é preciso configurar CORS em desenvolvimento.
O banco fica em `backend/data/estoque.db` e é criado automaticamente na primeira execução.

### Testes

```bash
cd backend
npm test
```

São 14 testes que cobrem os 3 cenários de cada uma das 3 features, além de CRUD, exclusão em cascata e upload malicioso.

Para testar manualmente, importe `backend/insomnia.json` no Insomnia (**Import → From File**). As requisições já estão organizadas por feature e por cenário.

## API

Base: `http://localhost:3000/api`

| Método | Rota | Descrição |
|--------|------|-----------|
| GET    | `/fornecedores?busca=` | Lista fornecedores (busca por nome, contato ou CNPJ) |
| GET    | `/fornecedores/:id` | Detalha um fornecedor |
| POST   | `/fornecedores` | Cadastra um fornecedor (JSON) |
| PUT    | `/fornecedores/:id` | Atualiza um fornecedor |
| DELETE | `/fornecedores/:id` | Remove um fornecedor e as associações dele |
| GET    | `/produtos?busca=` | Lista produtos com o total de fornecedores |
| GET    | `/produtos/categorias` | Lista as categorias pré-definidas |
| GET    | `/produtos/:id` | Detalha um produto |
| POST   | `/produtos` | Cadastra um produto (`multipart/form-data`, campo `imagem` opcional) |
| PUT    | `/produtos/:id` | Atualiza um produto (`remover_imagem=true` apaga a imagem) |
| DELETE | `/produtos/:id` | Remove um produto, a imagem e as associações dele |
| GET    | `/produtos/:id/fornecedores` | Lista os fornecedores de um produto |
| POST   | `/produtos/:id/fornecedores` | Associa um fornecedor. Body: `{ "fornecedor_id": 1 }` |
| DELETE | `/produtos/:id/fornecedores/:fornecedorId` | Desassocia um fornecedor |
| GET    | `/fornecedores/:id/produtos` | Lista os produtos de um fornecedor (consulta inversa) |

Formato dos erros:

```json
{ "mensagem": "Dados inválidos.", "erros": { "cnpj": "CNPJ inválido." } }
```

| Status | Quando |
|--------|--------|
| `400` | Validação falhou. `erros` traz a mensagem de cada campo. |
| `404` | O recurso não existe. |
| `409` | CNPJ, código de barras ou associação duplicados. Usa a mensagem exata da história de usuário. |

## Regras de negócio implementadas

- **CNPJ**: obrigatório e único. É validado pelos dígitos verificadores e armazenado só com números, então `11.222.333/0001-81` e `11222333000181` contam como o mesmo CNPJ.
- **Telefone**: aceita fixo `(00) 0000-0000` ou celular `(00) 00000-0000`. A máscara se ajusta conforme o usuário digita.
- **Código de barras**: opcional, só números, de 8 a 14 dígitos (EAN-8 a GTIN-14). Quando informado, precisa ser único.
- **Categoria**: lista pré-definida. A opção **Outro** abre um campo para especificar a categoria, e o valor digitado é o que fica salvo.
- **Imagem**: JPG, PNG ou WEBP de até 2 MB. O servidor confere o conteúdo real do arquivo (*magic bytes*), não só a extensão, e gera um nome aleatório para ele.
- **Exclusão**: apagar um produto ou fornecedor remove as associações (`ON DELETE CASCADE`). Apagar um produto também remove a imagem dele do disco.
- **Validação dupla**: o frontend valida para dar resposta imediata, e o backend valida de novo, porque é ele quem garante as regras.

## Segurança

- Todas as consultas SQL são parametrizadas, o que impede SQL injection.
- O `helmet` envia os cabeçalhos de segurança, e o CORS só aceita a origem definida em `CORS_ORIGIN`.
- O corpo JSON é limitado a 100 KB, e o upload tem limite de tamanho, quantidade e tipo de arquivo.
- Erros 500 não expõem o stack trace para o cliente.
- **LGPD**: o cadastro de fornecedor guarda o nome e o e-mail do contato principal, que são dados pessoais. Esses dados ficam só no banco local e não são registrados em log. Se o sistema for para produção, ele vai precisar de autenticação e de uma política de retenção desses dados.

## Variáveis de ambiente (backend)

| Variável | Padrão |
|----------|--------|
| `PORT` | `3000` |
| `DB_PATH` | `backend/data/estoque.db` |
| `UPLOAD_DIR` | `backend/uploads` |
| `CORS_ORIGIN` | `http://localhost:5173` |

No frontend, use `VITE_API_URL` para apontar para a API quando o frontend e o backend estiverem em domínios diferentes.

## Decisões em relação à apostila

- **Vite em vez de `create-react-app`**: o time do React descontinuou o CRA, e o Vite é o caminho recomendado hoje. O resultado é o mesmo: uma SPA React.
- **Preço**: a Etapa 2 cita o preço no controlador de produto, mas o protótipo da Fase 1 não tem esse campo. Ele foi incluído como **opcional**.
- **Monorepo**: backend e frontend ficam no mesmo repositório, o que facilita a avaliação e o portfólio.

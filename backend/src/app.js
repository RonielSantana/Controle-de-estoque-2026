const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rotas = require('./routes');
const { naoEncontrado, tratadorErros } = require('./middlewares/erros');
const { UPLOAD_DIR } = require('./middlewares/upload');

const app = express();

const origens = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.disable('x-powered-by');
// As imagens são carregadas pelo frontend (outra origem em dev), por isso o CORP cross-origin
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: origens }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    dotfiles: 'deny',
    index: false,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
);
app.use('/api', rotas);

app.use(naoEncontrado);
app.use(tratadorErros);

module.exports = app;

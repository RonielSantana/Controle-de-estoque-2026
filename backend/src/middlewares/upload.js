const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { HttpError } = require('./erros');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Extensão derivada do MIME (nunca do nome enviado pelo usuário) e nome aleatório: evita path traversal e sobrescrita
const TIPOS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Assinaturas binárias ("magic bytes") — o MIME do cliente pode ser forjado
const ASSINATURAS = [
  { ext: '.jpg', ok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: '.png', ok: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: '.webp', ok: (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' },
];

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${TIPOS[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 20 },
  fileFilter: (req, file, cb) => {
    if (!TIPOS[file.mimetype]) {
      return cb(new HttpError(400, 'Dados inválidos.', { imagem: 'Envie uma imagem JPG, PNG ou WEBP.' }));
    }
    cb(null, true);
  },
});

/** Confere o conteúdo real do arquivo após o upload; remove e rejeita se não bater. */
function conferirAssinatura(req, res, next) {
  if (!req.file) return next();
  const fd = fs.openSync(req.file.path, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const esperado = path.extname(req.file.filename);
  const assinatura = ASSINATURAS.find((a) => a.ext === esperado);
  if (!assinatura || !assinatura.ok(buf)) {
    removerArquivo(req.file.filename);
    return next(new HttpError(400, 'Dados inválidos.', { imagem: 'O arquivo enviado não é uma imagem válida.' }));
  }
  next();
}

function removerArquivo(nome) {
  if (!nome) return;
  const alvo = path.join(UPLOAD_DIR, path.basename(nome));
  fs.rm(alvo, { force: true }, () => {});
}

module.exports = { upload, conferirAssinatura, removerArquivo, UPLOAD_DIR };

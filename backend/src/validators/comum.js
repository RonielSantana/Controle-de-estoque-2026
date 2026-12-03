const somenteDigitos = (v) => String(v ?? '').replace(/\D/g, '');

const texto = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

/** Valida CNPJ numérico pelos dígitos verificadores (módulo 11). */
function cnpjValido(valor) {
  const c = somenteDigitos(valor);
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;

  const calcDV = (base) => {
    let peso = base.length - 7;
    let soma = 0;
    for (const d of base) {
      soma += Number(d) * peso--;
      if (peso < 2) peso = 9;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const dv1 = calcDV(c.slice(0, 12));
  const dv2 = calcDV(c.slice(0, 12) + dv1);
  return c.endsWith(`${dv1}${dv2}`);
}

const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;

/** Fixo (10 dígitos) ou celular (11 dígitos, 9 após o DDD). DDD não pode começar com 0. */
function telefoneValido(v) {
  const t = somenteDigitos(v);
  if (!/^[1-9]{2}/.test(t)) return false;
  if (t.length === 10) return /^[1-9]{2}[2-5]\d{7}$/.test(t);
  if (t.length === 11) return /^[1-9]{2}9\d{8}$/.test(t);
  return false;
}

/** Data ISO YYYY-MM-DD existente no calendário. */
function dataValida(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

module.exports = { somenteDigitos, texto, cnpjValido, emailValido, telefoneValido, dataValida };

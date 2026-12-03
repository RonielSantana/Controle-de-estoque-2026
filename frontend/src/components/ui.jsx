import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/** Rótulo + controle + mensagem de erro ao lado do campo (3º cenário das histórias). */
export function Campo({ id, rotulo, obrigatorio, erro, dica, children, className = '' }) {
  return (
    <div className={`campo ${erro ? 'campo--erro' : ''} ${className}`}>
      <label htmlFor={id}>
        {rotulo} {obrigatorio && <span className="obrigatorio" aria-hidden="true">*</span>}
      </label>
      {children}
      {erro ? (
        <p className="campo__erro" id={`${id}-erro`} role="alert">
          {erro}
        </p>
      ) : (
        dica && <p className="campo__dica">{dica}</p>
      )}
    </div>
  );
}

/** Propriedades de acessibilidade para inputs com erro. */
export const a11y = (id, erro, obrigatorio) => ({
  id,
  name: id,
  'aria-invalid': erro ? 'true' : undefined,
  'aria-describedby': erro ? `${id}-erro` : undefined,
  'aria-required': obrigatorio || undefined,
});

export function Cabecalho({ titulo, voltarPara, children }) {
  const navigate = useNavigate();
  return (
    <header className="cabecalho">
      {voltarPara && (
        <button type="button" className="btn btn--icone" onClick={() => navigate(voltarPara)} aria-label="Voltar">
          ←
        </button>
      )}
      <h1>{titulo}</h1>
      <div className="cabecalho__acoes">{children}</div>
    </header>
  );
}

export function Confirmacao({ aberto, titulo, texto, rotuloConfirmar = 'Excluir', onConfirmar, onCancelar }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog ref={ref} className="dialogo" onCancel={onCancelar} aria-labelledby="dlg-titulo">
      <h2 id="dlg-titulo">{titulo}</h2>
      <p>{texto}</p>
      <div className="dialogo__acoes">
        <button type="button" className="btn" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="button" className="btn btn--perigo" onClick={onConfirmar}>
          {rotuloConfirmar}
        </button>
      </div>
    </dialog>
  );
}

export const Carregando = () => (
  <div className="estado" aria-busy="true">
    Carregando…
  </div>
);

export const Vazio = ({ children }) => <div className="estado">{children}</div>;

/** Foca o primeiro campo com erro após uma submissão inválida. */
export function focarPrimeiroErro(form) {
  requestAnimationFrame(() => form?.querySelector('[aria-invalid="true"]')?.focus());
}

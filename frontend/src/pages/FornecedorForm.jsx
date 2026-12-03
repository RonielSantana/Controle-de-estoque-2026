import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { Cabecalho, Campo, Carregando, a11y, focarPrimeiroErro } from '../components/ui';
import { cnpjValido, emailValido, mascaraCnpj, mascaraTelefone, telefoneValido } from '../utils/formatos';

const VAZIO = { nome_empresa: '', cnpj: '', endereco: '', telefone: '', email: '', contato_principal: '' };

function validar(f) {
  const e = {};
  if (!f.nome_empresa.trim()) e.nome_empresa = 'Nome da empresa é obrigatório.';
  if (!f.cnpj) e.cnpj = 'CNPJ é obrigatório.';
  else if (!cnpjValido(f.cnpj)) e.cnpj = 'CNPJ inválido.';
  if (!f.endereco.trim()) e.endereco = 'Endereço é obrigatório.';
  else if (f.endereco.trim().length < 10) e.endereco = 'Informe o endereço completo.';
  if (!f.telefone) e.telefone = 'Telefone é obrigatório.';
  else if (!telefoneValido(f.telefone)) e.telefone = 'Telefone inválido. Use DDD + número.';
  if (!f.email.trim()) e.email = 'E-mail é obrigatório.';
  else if (!emailValido(f.email.trim())) e.email = 'E-mail inválido.';
  if (!f.contato_principal.trim()) e.contato_principal = 'Contato principal é obrigatório.';
  return e;
}

export default function FornecedorForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navigate = useNavigate();
  const notificar = useToast();
  const formRef = useRef(null);
  const [form, setForm] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [carregando, setCarregando] = useState(editando);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!editando) return;
    api.fornecedores
      .obter(id)
      .then((f) =>
        setForm({ ...f, cnpj: mascaraCnpj(f.cnpj), telefone: mascaraTelefone(f.telefone) })
      )
      .catch((e) => {
        notificar(e.message, 'erro');
        navigate('/fornecedores');
      })
      .finally(() => setCarregando(false));
  }, [id, editando, navigate, notificar]);

  const alterar = (campo, mascara) => (ev) => {
    const valor = mascara ? mascara(ev.target.value) : ev.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros(({ [campo]: _, ...resto }) => resto);
  };

  async function enviar(ev) {
    ev.preventDefault();
    const e = validar(form);
    setErros(e);
    if (Object.keys(e).length) return focarPrimeiroErro(formRef.current);

    setSalvando(true);
    try {
      const r = editando ? await api.fornecedores.atualizar(id, form) : await api.fornecedores.criar(form);
      notificar(r.mensagem);
      navigate('/fornecedores');
    } catch (err) {
      setErros(err.erros || {});
      notificar(err.message, 'erro');
      focarPrimeiroErro(formRef.current);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Carregando />;

  return (
    <>
      <Cabecalho titulo={editando ? 'Editar Fornecedor' : 'Cadastro de Fornecedor'} voltarPara="/fornecedores" />
      <form ref={formRef} className="cartao formulario" onSubmit={enviar} noValidate>
        <Campo id="nome_empresa" rotulo="Nome da Empresa" obrigatorio erro={erros.nome_empresa} className="col-2">
          <input
            {...a11y('nome_empresa', erros.nome_empresa, true)}
            placeholder="Insira o nome da empresa"
            maxLength={150}
            value={form.nome_empresa}
            onChange={alterar('nome_empresa')}
            autoFocus
          />
        </Campo>

        <Campo id="cnpj" rotulo="CNPJ" obrigatorio erro={erros.cnpj}>
          <input
            {...a11y('cnpj', erros.cnpj, true)}
            placeholder="00.000.000/0000-00"
            inputMode="numeric"
            value={form.cnpj}
            onChange={alterar('cnpj', mascaraCnpj)}
          />
        </Campo>

        <Campo id="telefone" rotulo="Telefone" obrigatorio erro={erros.telefone}>
          <input
            {...a11y('telefone', erros.telefone, true)}
            type="tel"
            placeholder="(00) 0000-0000"
            inputMode="tel"
            value={form.telefone}
            onChange={alterar('telefone', mascaraTelefone)}
          />
        </Campo>

        <Campo id="endereco" rotulo="Endereço" obrigatorio erro={erros.endereco} className="col-2">
          <textarea
            {...a11y('endereco', erros.endereco, true)}
            placeholder="Insira o endereço completo da empresa"
            rows={3}
            maxLength={300}
            value={form.endereco}
            onChange={alterar('endereco')}
          />
        </Campo>

        <Campo id="email" rotulo="E-mail" obrigatorio erro={erros.email}>
          <input
            {...a11y('email', erros.email, true)}
            type="email"
            placeholder="exemplo@fornecedor.com"
            autoComplete="email"
            value={form.email}
            onChange={alterar('email')}
          />
        </Campo>

        <Campo id="contato_principal" rotulo="Contato Principal" obrigatorio erro={erros.contato_principal}>
          <input
            {...a11y('contato_principal', erros.contato_principal, true)}
            placeholder="Nome do contato principal"
            maxLength={120}
            value={form.contato_principal}
            onChange={alterar('contato_principal')}
          />
        </Campo>

        <div className="formulario__acoes col-2">
          <button type="button" className="btn" onClick={() => navigate('/fornecedores')}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--primario" disabled={salvando}>
            {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Cadastrar'}
          </button>
        </div>
      </form>
    </>
  );
}

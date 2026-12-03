import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, urlImagem } from '../api/client';
import { useToast } from '../components/Toast';
import { Cabecalho, Campo, Carregando, Confirmacao, Vazio } from '../components/ui';
import { mascaraCnpj } from '../utils/formatos';

export default function AssociacaoFornecedores() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notificar = useToast();
  const [produto, setProduto] = useState(null);
  const [todos, setTodos] = useState([]);
  const [associados, setAssociados] = useState([]);
  const [selecionado, setSelecionado] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [desassociar, setDesassociar] = useState(null);

  const recarregarAssociados = useCallback(() => api.produtos.fornecedores(id).then(setAssociados), [id]);

  useEffect(() => {
    Promise.all([api.produtos.obter(id), api.fornecedores.listar(), api.produtos.fornecedores(id)])
      .then(([p, f, a]) => {
        setProduto(p);
        setTodos(f);
        setAssociados(a);
      })
      .catch((e) => {
        notificar(e.message, 'erro');
        navigate('/produtos');
      });
  }, [id, navigate, notificar]);

  async function associar(ev) {
    ev.preventDefault();
    if (!selecionado) {
      setErro('Selecione um fornecedor.');
      return;
    }
    setEnviando(true);
    try {
      // O 2º cenário (fornecedor já associado) é validado pelo backend, que devolve a mensagem da história
      const r = await api.produtos.associar(id, Number(selecionado));
      notificar(r.mensagem);
      setSelecionado('');
      await recarregarAssociados();
    } catch (e) {
      notificar(e.message, 'erro');
      if (e.status !== 409) setErro(e.erros?.fornecedor_id || '');
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarDesassociacao() {
    try {
      const r = await api.produtos.desassociar(id, desassociar.id);
      notificar(r.mensagem);
      await recarregarAssociados();
    } catch (e) {
      notificar(e.message, 'erro');
    } finally {
      setDesassociar(null);
    }
  }

  if (!produto) return <Carregando />;

  const idsAssociados = new Set(associados.map((a) => a.id));

  return (
    <>
      <Cabecalho titulo="Associação de Fornecedor a Produto" voltarPara="/produtos" />

      <section className="cartao detalhes detalhes--produto" aria-label="Detalhes do produto">
        {produto.imagem && <img src={urlImagem(produto.imagem)} alt={produto.nome} className="detalhes__imagem" />}
        <div className="detalhes__campos">
          <label>
            <span className="sutil">Nome do Produto</span>
            <input readOnly value={produto.nome} />
          </label>
          <label>
            <span className="sutil">Código de Barras</span>
            <input readOnly value={produto.codigo_barras || '—'} className="mono" />
          </label>
          <label className="col-2">
            <span className="sutil">Descrição</span>
            <textarea readOnly rows={2} value={produto.descricao} />
          </label>
        </div>
      </section>

      <form className="cartao associar" onSubmit={associar} noValidate>
        <Campo id="fornecedor" rotulo="Seleção de Fornecedor" erro={erro}>
          <select
            id="fornecedor"
            value={selecionado}
            aria-invalid={erro ? 'true' : undefined}
            aria-describedby={erro ? 'fornecedor-erro' : undefined}
            onChange={(e) => {
              setSelecionado(e.target.value);
              setErro('');
            }}
          >
            <option value="">Selecione um fornecedor</option>
            {todos.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome_empresa} — {mascaraCnpj(f.cnpj)}
                {idsAssociados.has(f.id) ? ' (já associado)' : ''}
              </option>
            ))}
          </select>
        </Campo>
        <button type="submit" className="btn btn--primario" disabled={enviando}>
          {enviando ? 'Associando…' : 'Associar Fornecedor'}
        </button>
      </form>
      {todos.length === 0 && (
        <p className="sutil">
          Nenhum fornecedor cadastrado. <Link to="/fornecedores/novo">Cadastre o primeiro</Link>.
        </p>
      )}

      <h2 className="subtitulo">Fornecedores Associados ({associados.length})</h2>
      {associados.length === 0 ? (
        <Vazio>Nenhum fornecedor associado a este produto.</Vazio>
      ) : (
        <div className="cartao tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome do Fornecedor</th>
                <th>CNPJ</th>
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {associados.map((f) => (
                <tr key={f.id}>
                  <td data-rotulo="Fornecedor">
                    <Link to={`/fornecedores/${f.id}/produtos`}>{f.nome_empresa}</Link>
                  </td>
                  <td data-rotulo="CNPJ" className="mono">{mascaraCnpj(f.cnpj)}</td>
                  <td className="acoes">
                    <button
                      type="button"
                      className="btn btn--leve btn--perigo-texto"
                      onClick={() => setDesassociar(f)}
                    >
                      Desassociar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Confirmacao
        aberto={Boolean(desassociar)}
        titulo="Desassociar fornecedor?"
        texto={`"${desassociar?.nome_empresa}" deixará de constar como fornecedor deste produto.`}
        rotuloConfirmar="Desassociar"
        onConfirmar={confirmarDesassociacao}
        onCancelar={() => setDesassociar(null)}
      />
    </>
  );
}

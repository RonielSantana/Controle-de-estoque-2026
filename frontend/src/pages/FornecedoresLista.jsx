import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { Cabecalho, Carregando, Confirmacao, Vazio } from '../components/ui';
import { useDebounce } from '../utils/useDebounce';
import { mascaraCnpj, mascaraTelefone } from '../utils/formatos';

export default function FornecedoresLista() {
  const notificar = useToast();
  const [lista, setLista] = useState(null);
  const [busca, setBusca] = useState('');
  const [excluir, setExcluir] = useState(null);
  const termo = useDebounce(busca);

  useEffect(() => {
    let ativo = true;
    api.fornecedores
      .listar(termo)
      .then((d) => ativo && setLista(d))
      .catch((e) => {
        if (!ativo) return;
        notificar(e.message, 'erro');
        setLista([]);
      });
    return () => {
      ativo = false;
    };
  }, [termo, notificar]);

  async function confirmarExclusao() {
    try {
      const r = await api.fornecedores.remover(excluir.id);
      setLista((l) => l.filter((f) => f.id !== excluir.id));
      notificar(r.mensagem);
    } catch (e) {
      notificar(e.message, 'erro');
    } finally {
      setExcluir(null);
    }
  }

  return (
    <>
      <Cabecalho titulo="Fornecedores">
        <Link to="/fornecedores/novo" className="btn btn--primario">
          + Novo fornecedor
        </Link>
      </Cabecalho>

      <input
        type="search"
        className="busca"
        placeholder="Buscar por nome, contato ou CNPJ"
        aria-label="Buscar fornecedores"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />

      {lista === null ? (
        <Carregando />
      ) : lista.length === 0 ? (
        <Vazio>
          {termo ? 'Nenhum fornecedor encontrado.' : 'Nenhum fornecedor cadastrado ainda.'}
        </Vazio>
      ) : (
        <div className="cartao tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>CNPJ</th>
                <th>Contato</th>
                <th>Telefone</th>
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((f) => (
                <tr key={f.id}>
                  <td data-rotulo="Empresa">
                    <strong>{f.nome_empresa}</strong>
                    <div className="sutil">{f.email}</div>
                  </td>
                  <td data-rotulo="CNPJ" className="mono">{mascaraCnpj(f.cnpj)}</td>
                  <td data-rotulo="Contato">{f.contato_principal}</td>
                  <td data-rotulo="Telefone" className="mono">{mascaraTelefone(f.telefone)}</td>
                  <td className="acoes">
                    <Link to={`/fornecedores/${f.id}/produtos`} className="btn btn--leve">
                      Produtos
                    </Link>
                    <Link to={`/fornecedores/${f.id}/editar`} className="btn btn--leve">
                      Editar
                    </Link>
                    <button type="button" className="btn btn--leve btn--perigo-texto" onClick={() => setExcluir(f)}>
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Confirmacao
        aberto={Boolean(excluir)}
        titulo="Excluir fornecedor?"
        texto={`"${excluir?.nome_empresa}" será removido e desassociado de todos os produtos. Essa ação não pode ser desfeita.`}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluir(null)}
      />
    </>
  );
}

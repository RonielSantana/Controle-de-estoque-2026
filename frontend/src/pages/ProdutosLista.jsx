import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, urlImagem } from '../api/client';
import { useToast } from '../components/Toast';
import { Cabecalho, Carregando, Confirmacao, Vazio } from '../components/ui';
import { useDebounce } from '../utils/useDebounce';
import { dataBR, moeda } from '../utils/formatos';
import { vencido } from '../utils/datas';

export default function ProdutosLista() {
  const notificar = useToast();
  const [lista, setLista] = useState(null);
  const [busca, setBusca] = useState('');
  const [excluir, setExcluir] = useState(null);
  const termo = useDebounce(busca);

  useEffect(() => {
    let ativo = true;
    api.produtos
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
      const r = await api.produtos.remover(excluir.id);
      setLista((l) => l.filter((p) => p.id !== excluir.id));
      notificar(r.mensagem);
    } catch (e) {
      notificar(e.message, 'erro');
    } finally {
      setExcluir(null);
    }
  }

  return (
    <>
      <Cabecalho titulo="Produtos">
        <Link to="/produtos/novo" className="btn btn--primario">
          + Novo produto
        </Link>
      </Cabecalho>

      <input
        type="search"
        className="busca"
        placeholder="Buscar por nome, código de barras ou categoria"
        aria-label="Buscar produtos"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />

      {lista === null ? (
        <Carregando />
      ) : lista.length === 0 ? (
        <Vazio>{termo ? 'Nenhum produto encontrado.' : 'Nenhum produto cadastrado ainda.'}</Vazio>
      ) : (
        <div className="cartao tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Estoque</th>
                <th>Preço</th>
                <th>Validade</th>
                <th>Fornec.</th>
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td data-rotulo="Produto">
                    <div className="produto-celula">
                      {p.imagem ? (
                        <img src={urlImagem(p.imagem)} alt="" className="miniatura" loading="lazy" />
                      ) : (
                        <span className="miniatura miniatura--vazia" aria-hidden="true">▦</span>
                      )}
                      <div>
                        <strong>{p.nome}</strong>
                        <div className="sutil mono">{p.codigo_barras || 'sem código'}</div>
                      </div>
                    </div>
                  </td>
                  <td data-rotulo="Categoria">
                    <span className="etiqueta">{p.categoria}</span>
                  </td>
                  <td data-rotulo="Estoque">
                    <span className={p.quantidade === 0 ? 'texto-alerta' : undefined}>{p.quantidade}</span>
                  </td>
                  <td data-rotulo="Preço">{moeda(p.preco)}</td>
                  <td data-rotulo="Validade">
                    <span className={vencido(p.data_validade) ? 'texto-alerta' : undefined}>
                      {dataBR(p.data_validade)}
                      {vencido(p.data_validade) && ' · vencido'}
                    </span>
                  </td>
                  <td data-rotulo="Fornecedores">{p.total_fornecedores}</td>
                  <td className="acoes">
                    <Link to={`/produtos/${p.id}/fornecedores`} className="btn btn--leve">
                      Fornecedores
                    </Link>
                    <Link to={`/produtos/${p.id}/editar`} className="btn btn--leve">
                      Editar
                    </Link>
                    <button type="button" className="btn btn--leve btn--perigo-texto" onClick={() => setExcluir(p)}>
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
        titulo="Excluir produto?"
        texto={`"${excluir?.nome}" e suas associações com fornecedores serão removidos. Essa ação não pode ser desfeita.`}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluir(null)}
      />
    </>
  );
}

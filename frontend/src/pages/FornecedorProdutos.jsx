import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { Cabecalho, Carregando, Vazio } from '../components/ui';
import { mascaraCnpj } from '../utils/formatos';

/** Consulta inversa da associação: quais produtos um fornecedor fornece. */
export default function FornecedorProdutos() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notificar = useToast();
  const [fornecedor, setFornecedor] = useState(null);
  const [produtos, setProdutos] = useState(null);

  useEffect(() => {
    Promise.all([api.fornecedores.obter(id), api.fornecedores.produtos(id)])
      .then(([f, p]) => {
        setFornecedor(f);
        setProdutos(p);
      })
      .catch((e) => {
        notificar(e.message, 'erro');
        navigate('/fornecedores');
      });
  }, [id, navigate, notificar]);

  if (!fornecedor) return <Carregando />;

  return (
    <>
      <Cabecalho titulo="Produtos do Fornecedor" voltarPara="/fornecedores" />
      <section className="cartao detalhes">
        <div>
          <span className="sutil">Empresa</span>
          <strong>{fornecedor.nome_empresa}</strong>
        </div>
        <div>
          <span className="sutil">CNPJ</span>
          <strong className="mono">{mascaraCnpj(fornecedor.cnpj)}</strong>
        </div>
        <div>
          <span className="sutil">Contato</span>
          <strong>{fornecedor.contato_principal}</strong>
        </div>
      </section>

      <h2 className="subtitulo">Produtos fornecidos ({produtos.length})</h2>
      {produtos.length === 0 ? (
        <Vazio>Este fornecedor ainda não está associado a nenhum produto.</Vazio>
      ) : (
        <div className="cartao tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Código de barras</th>
                <th>Categoria</th>
                <th>Estoque</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map((p) => (
                <tr key={p.id}>
                  <td data-rotulo="Produto">
                    <Link to={`/produtos/${p.id}/fornecedores`}>{p.nome}</Link>
                  </td>
                  <td data-rotulo="Código" className="mono">{p.codigo_barras || '—'}</td>
                  <td data-rotulo="Categoria">{p.categoria}</td>
                  <td data-rotulo="Estoque">{p.quantidade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

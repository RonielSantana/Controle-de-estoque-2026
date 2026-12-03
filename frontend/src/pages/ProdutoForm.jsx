import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, urlImagem } from '../api/client';
import { useToast } from '../components/Toast';
import { Cabecalho, Campo, Carregando, a11y, focarPrimeiroErro } from '../components/ui';
import { dataValida } from '../utils/datas';

const VAZIO = {
  nome: '',
  codigo_barras: '',
  descricao: '',
  quantidade: '',
  preco: '',
  categoria: '',
  categoria_outro: '',
  data_validade: '',
};
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGEM = 2 * 1024 * 1024;

function validar(f, categorias) {
  const e = {};
  if (!f.nome.trim()) e.nome = 'Nome do produto é obrigatório.';
  if (f.codigo_barras && !/^\d{8,14}$/.test(f.codigo_barras))
    e.codigo_barras = 'O código de barras deve ter entre 8 e 14 dígitos numéricos.';
  if (!f.descricao.trim()) e.descricao = 'Descrição é obrigatória.';
  if (f.quantidade !== '' && !/^\d+$/.test(String(f.quantidade)))
    e.quantidade = 'Quantidade deve ser um número inteiro maior ou igual a zero.';
  if (f.preco !== '' && !(Number(String(f.preco).replace(',', '.')) >= 0)) e.preco = 'Preço inválido.';
  if (!f.categoria) e.categoria = 'Categoria é obrigatória.';
  else if (f.categoria === 'Outro' && !f.categoria_outro.trim()) e.categoria_outro = 'Especifique a categoria.';
  else if (f.categoria !== 'Outro' && !categorias.includes(f.categoria)) e.categoria = 'Categoria inválida.';
  if (f.data_validade && !dataValida(f.data_validade)) e.data_validade = 'Data de validade inválida.';
  return e;
}

export default function ProdutoForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navigate = useNavigate();
  const notificar = useToast();
  const formRef = useRef(null);
  const inputImagem = useRef(null);
  const [form, setForm] = useState(VAZIO);
  const [categorias, setCategorias] = useState([]);
  const [imagem, setImagem] = useState(null); // File novo
  const [preview, setPreview] = useState(null);
  const [imagemAtual, setImagemAtual] = useState(null);
  const [removerImagem, setRemoverImagem] = useState(false);
  const [erros, setErros] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const tarefas = [api.produtos.categorias()];
    if (editando) tarefas.push(api.produtos.obter(id));
    Promise.all(tarefas)
      .then(([cats, p]) => {
        setCategorias(cats);
        if (p) {
          const padrao = cats.includes(p.categoria);
          setForm({
            nome: p.nome,
            codigo_barras: p.codigo_barras ?? '',
            descricao: p.descricao,
            quantidade: String(p.quantidade),
            preco: p.preco == null ? '' : String(p.preco).replace('.', ','),
            categoria: padrao ? p.categoria : 'Outro',
            categoria_outro: padrao ? '' : p.categoria,
            data_validade: p.data_validade ?? '',
          });
          setImagemAtual(p.imagem);
        }
      })
      .catch((e) => {
        notificar(e.message, 'erro');
        navigate('/produtos');
      })
      .finally(() => setCarregando(false));
  }, [id, editando, navigate, notificar]);

  // Libera a URL temporária do preview para não vazar memória
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const alterar = (campo) => (ev) => {
    let valor = ev.target.value;
    if (campo === 'codigo_barras') valor = valor.replace(/\D/g, '').slice(0, 14);
    if (campo === 'quantidade') valor = valor.replace(/\D/g, '');
    if (campo === 'preco') valor = valor.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, '');
    setForm((f) => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros(({ [campo]: _, ...resto }) => resto);
  };

  function escolherImagem(ev) {
    const arq = ev.target.files?.[0];
    if (!arq) return;
    if (!TIPOS_IMAGEM.includes(arq.type)) {
      setErros((e) => ({ ...e, imagem: 'Envie uma imagem JPG, PNG ou WEBP.' }));
      ev.target.value = '';
      return;
    }
    if (arq.size > MAX_IMAGEM) {
      setErros((e) => ({ ...e, imagem: 'A imagem deve ter no máximo 2 MB.' }));
      ev.target.value = '';
      return;
    }
    setErros(({ imagem: _, ...resto }) => resto);
    setImagem(arq);
    setPreview(URL.createObjectURL(arq));
    setRemoverImagem(false);
  }

  function tirarImagem() {
    setImagem(null);
    setPreview(null);
    if (imagemAtual) setRemoverImagem(true);
    if (inputImagem.current) inputImagem.current.value = '';
  }

  async function enviar(ev) {
    ev.preventDefault();
    const e = validar(form, categorias);
    setErros(e);
    if (Object.keys(e).length) return focarPrimeiroErro(formRef.current);

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (imagem) fd.append('imagem', imagem);
    if (removerImagem) fd.append('remover_imagem', 'true');

    setSalvando(true);
    try {
      const r = editando ? await api.produtos.atualizar(id, fd) : await api.produtos.criar(fd);
      notificar(r.mensagem);
      navigate('/produtos');
    } catch (err) {
      setErros(err.erros || {});
      notificar(err.message, 'erro');
      focarPrimeiroErro(formRef.current);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Carregando />;

  const imagemExibida = preview || (!removerImagem && urlImagem(imagemAtual));

  return (
    <>
      <Cabecalho titulo={editando ? 'Editar Produto' : 'Cadastro de Produto'} voltarPara="/produtos" />
      <form ref={formRef} className="cartao formulario" onSubmit={enviar} noValidate>
        <Campo id="nome" rotulo="Nome do Produto" obrigatorio erro={erros.nome} className="col-2">
          <input
            {...a11y('nome', erros.nome, true)}
            placeholder="Insira o nome do produto"
            maxLength={150}
            value={form.nome}
            onChange={alterar('nome')}
            autoFocus
          />
        </Campo>

        <Campo id="codigo_barras" rotulo="Código de Barras" erro={erros.codigo_barras} dica="EAN-8 a EAN-14, só números">
          <input
            {...a11y('codigo_barras', erros.codigo_barras)}
            placeholder="Insira o código de barras"
            inputMode="numeric"
            value={form.codigo_barras}
            onChange={alterar('codigo_barras')}
          />
        </Campo>

        <Campo id="categoria" rotulo="Categoria" obrigatorio erro={erros.categoria}>
          <select {...a11y('categoria', erros.categoria, true)} value={form.categoria} onChange={alterar('categoria')}>
            <option value="">Selecione uma categoria</option>
            {categorias.map((c) => (
              <option key={c}>{c}</option>
            ))}
            <option value="Outro">Outro</option>
          </select>
        </Campo>

        {form.categoria === 'Outro' && (
          <Campo id="categoria_outro" rotulo="Qual categoria?" obrigatorio erro={erros.categoria_outro} className="col-2">
            <input
              {...a11y('categoria_outro', erros.categoria_outro, true)}
              placeholder="Especifique a categoria"
              maxLength={60}
              value={form.categoria_outro}
              onChange={alterar('categoria_outro')}
            />
          </Campo>
        )}

        <Campo id="descricao" rotulo="Descrição" obrigatorio erro={erros.descricao} className="col-2">
          <textarea
            {...a11y('descricao', erros.descricao, true)}
            placeholder="Descreva brevemente o produto"
            rows={3}
            maxLength={1000}
            value={form.descricao}
            onChange={alterar('descricao')}
          />
        </Campo>

        <Campo id="quantidade" rotulo="Quantidade em Estoque" erro={erros.quantidade}>
          <input
            {...a11y('quantidade', erros.quantidade)}
            placeholder="Quantidade disponível"
            inputMode="numeric"
            value={form.quantidade}
            onChange={alterar('quantidade')}
          />
        </Campo>

        <Campo id="preco" rotulo="Preço (R$)" erro={erros.preco}>
          <input
            {...a11y('preco', erros.preco)}
            placeholder="0,00"
            inputMode="decimal"
            value={form.preco}
            onChange={alterar('preco')}
          />
        </Campo>

        <Campo id="data_validade" rotulo="Data de Validade" erro={erros.data_validade} dica="Se aplicável">
          <input
            {...a11y('data_validade', erros.data_validade)}
            type="date"
            title="Selecione a data de validade"
            value={form.data_validade}
            onChange={alterar('data_validade')}
          />
        </Campo>

        <Campo id="imagem" rotulo="Imagem do Produto" erro={erros.imagem} dica="Se aplicável · JPG, PNG ou WEBP até 2 MB">
          <div className="upload">
            {imagemExibida && <img src={imagemExibida} alt="Pré-visualização do produto" className="upload__preview" />}
            <input
              ref={inputImagem}
              {...a11y('imagem', erros.imagem)}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={escolherImagem}
            />
            {imagemExibida && (
              <button type="button" className="btn btn--leve btn--perigo-texto" onClick={tirarImagem}>
                Remover imagem
              </button>
            )}
          </div>
        </Campo>

        <div className="formulario__acoes col-2">
          <button type="button" className="btn" onClick={() => navigate('/produtos')}>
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

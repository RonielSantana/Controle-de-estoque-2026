import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import ProdutosLista from './pages/ProdutosLista';
import ProdutoForm from './pages/ProdutoForm';
import AssociacaoFornecedores from './pages/AssociacaoFornecedores';
import FornecedoresLista from './pages/FornecedoresLista';
import FornecedorForm from './pages/FornecedorForm';
import FornecedorProdutos from './pages/FornecedorProdutos';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="app">
          <nav className="menu" aria-label="Navegação principal">
            <span className="menu__marca">
              <span className="menu__logo" aria-hidden="true">▦</span> Estoque
            </span>
            <NavLink to="/produtos">Produtos</NavLink>
            <NavLink to="/fornecedores">Fornecedores</NavLink>
          </nav>
          <main className="conteudo">
            <Routes>
              <Route path="/" element={<Navigate to="/produtos" replace />} />
              <Route path="/produtos" element={<ProdutosLista />} />
              <Route path="/produtos/novo" element={<ProdutoForm />} />
              <Route path="/produtos/:id/editar" element={<ProdutoForm />} />
              <Route path="/produtos/:id/fornecedores" element={<AssociacaoFornecedores />} />
              <Route path="/fornecedores" element={<FornecedoresLista />} />
              <Route path="/fornecedores/novo" element={<FornecedorForm />} />
              <Route path="/fornecedores/:id/editar" element={<FornecedorForm />} />
              <Route path="/fornecedores/:id/produtos" element={<FornecedorProdutos />} />
              <Route path="*" element={<p className="estado">Página não encontrada.</p>} />
            </Routes>
          </main>
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}

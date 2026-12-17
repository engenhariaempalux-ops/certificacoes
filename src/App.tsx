import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase, MODO_DEMO } from './lib/supabase'
import { DadosProvider, useDados } from './lib/dados'
import { demo } from './lib/demo'
import { hojeBR } from './lib/resumo'
import { Login } from './pages/Login'
import { Inicio } from './pages/Inicio'
import { Fornecedores } from './pages/Fornecedores'

export default function App() {
  const [sessao, setSessao] = useState<Session | null | undefined>(MODO_DEMO ? null : undefined)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (sessao === undefined) return <div className="vazio">Carregando…</div>
  if (!MODO_DEMO && !sessao) return <Login />

  return (
    <DadosProvider>
      <Topo email={sessao?.user.email ?? null} />
      <Conteudo />
    </DadosProvider>
  )
}

function Topo({ email }: { email: string | null }) {
  return (
    <>
      <header className="topo">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <NavLink to="/" className="marca">
            <span className="marca-ico">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            </span>
            Controle de Certificação
          </NavLink>
          <nav className="nav" aria-label="Seções">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'ativo' : '')}>Visão geral</NavLink>
            <NavLink to="/fornecedores" className={({ isActive }) => (isActive ? 'ativo' : '')}>Fornecedores</NavLink>
          </nav>
        </div>
        <div className="usuario">
          <span>Hoje, {hojeBR()}</span>
          {email && <span>· {email}</span>}
          {supabase && <button className="btn btn-sm" onClick={() => supabase!.auth.signOut()}>Sair</button>}
        </div>
      </header>
      {MODO_DEMO && (
        <div className="aviso-demo">
          Modo demonstração: dados de exemplo, salvos só neste navegador. Para usar com a equipe, configure o Supabase (veja o README).{' '}
          <button className="btn btn-sm" style={{ height: 24, marginLeft: 6 }} onClick={() => { demo.reiniciar(); location.reload() }}>Restaurar exemplo</button>
        </div>
      )}
    </>
  )
}

function Conteudo() {
  const { carregando, erro, recarregar } = useDados()
  if (carregando) return <div className="vazio">Carregando dados…</div>
  if (erro)
    return (
      <div className="pagina">
        <div className="erro">Não foi possível carregar os dados: {erro}</div>
        <div><button className="btn" onClick={recarregar}>Tentar de novo</button></div>
      </div>
    )
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/fornecedores" element={<Fornecedores />} />
      <Route path="/fornecedores/:id" element={<Fornecedores />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

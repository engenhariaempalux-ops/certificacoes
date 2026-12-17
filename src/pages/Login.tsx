import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Logo, Lux } from '../components/Marca'

/** Entrada por link mágico: a pessoa digita o e-mail e recebe um link para entrar. Só funciona para quem foi convidado. */
export function Login() {
  const [email, setEmail] = useState('')
  const [estado, setEstado] = useState<'livre' | 'enviando' | 'enviado'>('livre')
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEstado('enviando')
    const { error } = await supabase!.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })
    if (error) {
      setEstado('livre')
      setErro(/signups not allowed|not found|user/i.test(error.message)
        ? 'Esse e-mail não tem acesso. Peça para o responsável te convidar.'
        : error.message)
    } else setEstado('enviado')
  }

  return (
    <div className="login">
      <section className="login-marca">
        <Logo variante="clara" altura={36} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', zIndex: 1 }}>
          <span className="kicker no-escuro">Controle de Certificação</span>
          <h1>Cada produto, do laboratório ao certificado.</h1>
          <p style={{ margin: 0, color: 'rgba(255,255,255,.78)', fontSize: 16, maxWidth: 440 }}>Acompanhe fornecedores, famílias e certificados num lugar só.</p>
        </div>
        <span className="pequeno" style={{ color: 'rgba(255,255,255,.6)', position: 'relative', zIndex: 1 }}>Confiança que ilumina!</span>
        <Lux pose="acenando" className="lux" />
      </section>
      <section className="login-form">
        <form onSubmit={enviar}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="kicker">Acesso da equipe</span>
            <h2 style={{ fontSize: 28 }}>Entrar</h2>
            <p className="mudo" style={{ margin: 0, fontSize: 14 }}>Digite seu e-mail da empresa. Você recebe um link de acesso, sem senha.</p>
          </div>
          {estado === 'enviado' ? (
            <div className="ok">Pronto! Abra o e-mail enviado para <b>{email}</b> e clique no link para entrar. Pode fechar esta aba.</div>
          ) : (
            <>
              <label className="campo">E-mail
                <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empalux.com.br" />
              </label>
              {erro && <div className="erro">{erro}</div>}
              <button className="btn btn-acento" style={{ height: 46, fontSize: 15 }} disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar link de acesso'}</button>
            </>
          )}
        </form>
      </section>
    </div>
  )
}

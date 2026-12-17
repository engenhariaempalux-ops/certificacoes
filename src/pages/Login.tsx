import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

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
      <form className="cartao" onSubmit={enviar}>
        <div className="marca">
          <span className="marca-ico">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
          </span>
          Controle de Certificação
        </div>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Entrar</h1>
          <p className="mudo" style={{ margin: '6px 0 0', fontSize: 13 }}>Digite seu e-mail da empresa. Vamos enviar um link de acesso, sem senha.</p>
        </div>
        {estado === 'enviado' ? (
          <div className="ok">Pronto! Abra o e-mail enviado para <b>{email}</b> e clique no link para entrar. Pode fechar esta aba.</div>
        ) : (
          <>
            <label className="campo">E-mail
              <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empalux.com.br" />
            </label>
            {erro && <div className="erro">{erro}</div>}
            <button className="btn btn-p" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar link de acesso'}</button>
          </>
        )}
      </form>
    </div>
  )
}

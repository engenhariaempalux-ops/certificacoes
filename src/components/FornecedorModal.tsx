import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { api } from '../lib/api'
import { useDados } from '../lib/dados'

export function FornecedorModal({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: (id: string) => void }) {
  const { recarregar } = useDados()
  const [nome, setNome] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!nome.trim()) return
    setSalvando(true)
    setErro(null)
    try {
      const f = await api.criarFornecedor(nome)
      await recarregar()
      aoCriar(f.id)
    } catch (err) {
      setErro((err as Error).message)
      setSalvando(false)
    }
  }

  return (
    <Modal titulo="Novo fornecedor" aoFechar={aoFechar}>
      <form onSubmit={salvar}>
        <div className="modal-corpo">
          <label className="campo">Nome do fornecedor (fábrica)
            <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} required placeholder="Ex.: Suktop" />
          </label>
          {erro && <div className="erro">{erro}</div>}
        </div>
        <div className="modal-rodape">
          <span />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={aoFechar}>Cancelar</button>
            <button className="btn btn-p" disabled={salvando}>{salvando ? 'Salvando…' : 'Cadastrar'}</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

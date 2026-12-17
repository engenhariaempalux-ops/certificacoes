import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { api } from '../lib/api'
import { useDados } from '../lib/dados'
import { dataBR } from '../lib/resumo'
import { PRIORIDADE, STATUS, STATUS_ORDEM, type Historico, type Prioridade, type ProdutoCompleto, type Status } from '../lib/types'

export function ProdutoModal({ fornecedorId, produto, aoFechar }: { fornecedorId: string; produto?: ProdutoCompleto; aoFechar: () => void }) {
  const { dados, produtos, aplicar, recarregar } = useDados()
  const atual = produto ? produtos.find((p) => p.id === produto.id) ?? produto : undefined
  const fornecedor = dados.fornecedores.find((f) => f.id === fornecedorId)
  const familiasDoForn = dados.familias.filter((f) => f.fornecedor_id === fornecedorId).map((f) => f.nome).sort()

  const [familia, setFamilia] = useState(atual?.familia ?? familiasDoForn[0] ?? '')
  const [codigo, setCodigo] = useState(atual?.codigo ?? '')
  const [descricao, setDescricao] = useState(atual?.descricao ?? '')
  const [status, setStatus] = useState<Status>(atual?.status ?? 'producao')
  const [prioridade, setPrioridade] = useState<Prioridade>(atual?.prioridade ?? 'media')
  const [observacao, setObservacao] = useState(atual?.observacao ?? '')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [hist, setHist] = useState<Historico[] | null>(null)

  useEffect(() => {
    if (atual) api.historico(atual.id).then(setHist).catch(() => setHist([]))
  }, [atual?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      const p = await api.salvarProduto({ fornecedor_id: fornecedorId, familia, codigo, descricao, status, prioridade, observacao }, dados.familias, atual?.id)
      if (!dados.familias.some((f) => f.id === p.familia_id)) await recarregar()
      else aplicar(p)
      aoFechar()
    } catch (err) {
      setErro((err as Error).message)
      setSalvando(false)
    }
  }

  async function excluir() {
    if (!atual || !confirm(`Excluir o produto ${atual.codigo}? Não dá para desfazer.`)) return
    try {
      await api.excluirProduto(atual.id)
      await recarregar()
      aoFechar()
    } catch (err) { setErro((err as Error).message) }
  }

  return (
    <Modal titulo={atual ? `Produto ${atual.codigo}` : 'Novo produto'} subtitulo={fornecedor?.nome} aoFechar={aoFechar}>
      <form onSubmit={salvar}>
        <div className="modal-corpo">
          <div className="linha-campos">
            <label className="campo">Família
              <input className="input" list="familias-lista" value={familia} onChange={(e) => setFamilia(e.target.value)} required placeholder="Escolha ou digite uma nova" />
              <datalist id="familias-lista">{familiasDoForn.map((f) => <option key={f} value={f} />)}</datalist>
            </label>
            <label className="campo">Código
              <input className="input" value={codigo} onChange={(e) => setCodigo(e.target.value)} required placeholder="Ex.: SK-101" />
            </label>
          </div>
          <label className="campo">Descrição
            <input className="input" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Descrição do produto" />
          </label>
          <div className="linha-campos">
            <label className="campo">Status
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                {STATUS_ORDEM.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
              </select>
            </label>
            <label className="campo">Prioridade
              <select className="input" value={prioridade} onChange={(e) => setPrioridade(e.target.value as Prioridade)}>
                {(Object.keys(PRIORIDADE) as Prioridade[]).map((p) => <option key={p} value={p}>{PRIORIDADE[p].label}</option>)}
              </select>
            </label>
          </div>
          <label className="campo">Observação
            <textarea className="input" rows={2} value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: e-mail enviado ao laboratório em 16/12" />
          </label>
          {erro && <div className="erro">{erro}</div>}
          {atual && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="secao-rot" style={{ padding: 0 }}>Histórico de status</span>
              {hist === null ? <span className="pequeno mudo">Carregando…</span> : !hist.length ? <span className="pequeno mudo">Sem mudanças registradas ainda.</span> : (
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                  {hist.map((h) => (
                    <li key={h.id} className="pequeno" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className="num mudo">{dataBR(h.alterado_em)}</span>
                      {h.status_anterior ? <>{STATUS[h.status_anterior].label} →</> : 'Cadastrado como'}
                      <span className={'chip ' + STATUS[h.status_novo].cls} style={{ fontSize: 11, padding: '1px 8px' }}>{STATUS[h.status_novo].label}</span>
                      {h.alterado_por && <span className="mudo">por {h.alterado_por}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="modal-rodape">
          {atual ? <button type="button" className="btn btn-perigo" onClick={excluir}>Excluir produto</button> : <span />}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={aoFechar}>Cancelar</button>
            <button className="btn btn-p" disabled={salvando}>{salvando ? 'Salvando…' : atual ? 'Salvar' : 'Cadastrar'}</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

import { useState } from 'react'
import { Modal } from './Modal'
import { api, type ResultadoImportacao } from '../lib/api'
import { useDados } from '../lib/dados'
import { baixarModelo, lerPlanilha, type Leitura } from '../lib/planilha'
import { STATUS } from '../lib/types'

const CAMPO: Record<string, string> = {
  fornecedor: 'Fornecedor', familia: 'Família', codigo: 'Código', descricao: 'Descrição',
  status: 'Status', prioridade: 'Prioridade', observacao: 'Observação', atualizado_em: 'Data',
}

export function ImportarModal({ fornecedorAtual, aoFechar }: { fornecedorAtual?: string; aoFechar: () => void }) {
  const { dados, recarregar } = useDados()
  const [leitura, setLeitura] = useState<Leitura | null>(null)
  const [nomeArq, setNomeArq] = useState('')
  const [destino, setDestino] = useState(fornecedorAtual ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [feito, setFeito] = useState<number | null>(null)
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null)

  async function escolher(f: File | undefined) {
    if (!f) return
    setErro(null); setLeitura(null); setResultado(null); setNomeArq(f.name)
    try { setLeitura(await lerPlanilha(f)) } catch (e) { setErro((e as Error).message) }
  }

  const semFornecedor = leitura && !leitura.colunas.fornecedor
  const nomeDestino = dados.fornecedores.find((f) => f.id === destino)?.nome ?? ''
  const linhas = leitura?.linhas.map((l) => (semFornecedor ? { ...l, fornecedor: nomeDestino } : l)) ?? []
  const semNome = linhas.filter((l) => !l.fornecedor).length
  const pode = !!linhas.length && !semNome && feito === null

  async function importar() {
    setErro(null); setFeito(0)
    try {
      const r = await api.importar(linhas, dados, setFeito)
      await recarregar()
      setResultado(r)
    } catch (e) {
      setErro('A importação parou no meio: ' + (e as Error).message + '. O que já entrou ficou salvo; corrija e importe de novo (não duplica).')
      await recarregar()
    } finally { setFeito(null) }
  }

  return (
    <Modal titulo="Importar planilha Excel" subtitulo="Cria o que falta e atualiza o que já existe, sem duplicar" largo aoFechar={aoFechar}
      rodape={<>
        <button className="btn" onClick={baixarModelo}>Baixar planilha modelo</button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={aoFechar}>{resultado ? 'Fechar' : 'Cancelar'}</button>
          {!resultado && <button className="btn btn-p" disabled={!pode} onClick={importar}>
            {feito !== null ? `Importando ${feito} de ${linhas.length}…` : linhas.length ? `Importar ${linhas.length} produtos` : 'Importar'}
          </button>}
        </div>
      </>}>
      <div className="modal-corpo">
        {resultado ? (
          <div className="ok">
            Importação concluída: {resultado.produtosNovos} produtos novos, {resultado.produtosAtualizados} atualizados,
            {' '}{resultado.familiasNovas} famílias novas e {resultado.fornecedoresNovos} fornecedores novos.
          </div>
        ) : (
          <>
            <label className="campo">Arquivo (.xlsx ou .csv)
              <input className="input" style={{ paddingTop: 6 }} type="file" accept=".xlsx,.csv" onChange={(e) => escolher(e.target.files?.[0])} />
            </label>
            <span className="pequeno mudo">
              A primeira aba é lida. Colunas reconhecidas: Fornecedor, Família, Código, Descrição, Status, Prioridade, Data e Observação (nessa ordem ou em qualquer outra).
              Um produto é considerado o mesmo quando tem o mesmo fornecedor, família e código.
            </span>
          </>
        )}
        {erro && <div className="erro">{erro}</div>}
        {leitura && !resultado && (
          <>
            <div className="pequeno">
              <b>{nomeArq}</b> · aba “{leitura.aba}” · {leitura.linhas.length} produtos encontrados.
              {' '}Colunas usadas: {Object.entries(leitura.colunas).map(([k, v]) => `${CAMPO[k]} ← “${v}”`).join(', ')}.
            </div>
            {semFornecedor && (
              <label className="campo" style={{ maxWidth: 360 }}>Importar todos os produtos para o fornecedor
                <select className="input" value={destino} onChange={(e) => setDestino(e.target.value)}>
                  <option value="">Escolha…</option>
                  {dados.fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </label>
            )}
            {leitura.avisos.length > 0 && (
              <ul className="pequeno" style={{ margin: 0, paddingLeft: 18, color: '#6E4300', maxHeight: 110, overflowY: 'auto' }}>
                {leitura.avisos.slice(0, 30).map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            )}
            <div className="rolagem" style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid var(--linha)', borderRadius: 6 }}>
              <table className="t" style={{ minWidth: 760 }}>
                <thead><tr>{['Fornecedor', 'Família', 'Código', 'Descrição', 'Status', 'Prioridade'].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                <tbody>
                  {linhas.slice(0, 100).map((l, i) => (
                    <tr key={i}>
                      <td>{l.fornecedor || <span style={{ color: '#B10E1C' }}>faltando</span>}</td>
                      <td>{l.familia}</td><td>{l.codigo}</td><td>{l.descricao}</td>
                      <td><span className={'chip ' + STATUS[l.status].cls}>{STATUS[l.status].label}</span></td>
                      <td>{l.prioridade === 'media' ? 'Média' : l.prioridade === 'alta' ? 'Alta' : 'Baixa'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {linhas.length > 100 && <span className="pequeno mudo">Mostrando as 100 primeiras linhas.</span>}
          </>
        )}
      </div>
    </Modal>
  )
}

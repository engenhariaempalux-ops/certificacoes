import { STATUS, STATUS_ORDEM, type Status } from '../lib/types'
import { pct, plural } from '../lib/resumo'

/** Gráfico de rosca com as três etapas e um texto no centro. */
export function Rosca({ qtd, tamanho, espessura = 14, centro, legenda }: {
  qtd: Record<Status, number>
  tamanho: number
  espessura?: number
  centro: React.ReactNode
  legenda?: string
}) {
  const n = qtd.producao + qtd.laboratorio + qtd.certificado
  const C = 2 * Math.PI * 40
  const gap = 1.4
  let acc = 0
  const segs = STATUS_ORDEM.map((s) => {
    const len = n ? (qtd[s] / n) * C : 0
    const vis = len > gap * 1.5 ? len - gap : len
    const seg = { s, vis, off: -acc }
    acc += len
    return seg
  })
  const aria = legenda ?? STATUS_ORDEM.map((s) => `${STATUS[s].label}: ${qtd[s]}`).join(', ')
  return (
    <div style={{ position: 'relative', width: tamanho, height: tamanho, flex: 'none' }}>
      <svg width={tamanho} height={tamanho} viewBox="0 0 100 100" role="img" aria-label={aria} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="#F0F0F0" strokeWidth={espessura} />
        {segs.map(({ s, vis, off }) => vis > 0 && (
          <circle key={s} cx="50" cy="50" r="40" fill="none" stroke={STATUS[s].cor} strokeWidth={espessura}
            strokeDasharray={`${vis} ${C - vis}`} strokeDashoffset={off}>
            <title>{`${STATUS[s].label}: ${plural(qtd[s], 'produto', 'produtos')} (${pct(qtd[s], n)}%)`}</title>
          </circle>
        ))}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
        {centro}
      </div>
    </div>
  )
}

export function StatusSelect({ valor, aoMudar, rotulo }: { valor: Status; aoMudar: (s: Status) => void; rotulo: string }) {
  return (
    <span className="sel-status">
      <select className={STATUS[valor].cls} value={valor} aria-label={rotulo} onChange={(e) => aoMudar(e.target.value as Status)}>
        {STATUS_ORDEM.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
      </select>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4A4A4A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </span>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../lib/dados'
import { dataBR, pct, plural, porFornecedor, resumir } from '../lib/resumo'
import { STATUS, STATUS_ORDEM } from '../lib/types'
import { Rosca } from '../components/Rosca'
import { ExportarModal } from '../components/ExportarModal'

export function Inicio() {
  const { dados, produtos } = useDados()
  const [exportar, setExportar] = useState(false)
  const emp = resumir(produtos)
  const fabricas = porFornecedor(dados.fornecedores, produtos)
  const maior = Math.max(1, ...fabricas.map((f) => f.resumo.n))

  const tiles = [
    [emp.n, 'produtos no total'],
    [emp.familias, 'famílias'],
    [dados.fornecedores.length, 'fábricas'],
    [emp.qtd.certificado, 'certificados emitidos'],
    [emp.faltam, 'faltam emitir'],
    [emp.familiasCompletas, emp.familiasCompletas === 1 ? 'família 100% certificada' : 'famílias 100% certificadas'],
  ] as const

  return (
    <main className="pagina">
      <div className="titulo-pag">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1>Visão geral</h1>
          <span className="mudo" style={{ fontSize: 13 }}>Acumulado de todas as fábricas · última atualização em {dataBR(emp.ultima)}</span>
        </div>
        <button className="btn btn-p" onClick={() => setExportar(true)} disabled={!emp.n}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
          Exportar resumo
        </button>
      </div>

      {!dados.fornecedores.length ? (
        <div className="cartao vazio">
          <b style={{ color: 'var(--texto)', fontSize: 16 }}>Nenhum fornecedor cadastrado ainda</b>
          <span>Comece cadastrando um fornecedor ou importe a planilha Excel que vocês já usam.</span>
          <Link className="btn btn-p" to="/fornecedores">Ir para Fornecedores</Link>
        </div>
      ) : (
        <>
          <section className="cartao" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>Empalux · acumulado total</h2>
              <span className="mudo" style={{ fontSize: 13 }}>
                {plural(dados.fornecedores.length, 'fábrica', 'fábricas')} · {plural(emp.familias, 'família', 'famílias')} · {plural(emp.n, 'produto', 'produtos')}
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 32 }}>
              <Rosca qtd={emp.qtd} tamanho={200} centro={<><span style={{ fontSize: 34, fontWeight: 700 }}>{emp.pct.certificado}%</span><span className="pequeno mudo">certificados</span></>} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: '1 1 220px', maxWidth: 280 }}>
                {STATUS_ORDEM.map((s) => (
                  <div key={s} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span className="dot" style={{ width: 10, height: 10, marginTop: 4, background: STATUS[s].cor }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                        {s === 'certificado' ? 'Certificados emitidos' : STATUS[s].label}<span className="num">{emp.pct[s]}%</span>
                      </span>
                      <span className="pequeno mudo">{plural(emp.qtd[s], 'produto', 'produtos')} · {plural(emp.familiasPor[s], 'família', 'famílias')}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="tiles">
                {tiles.map(([v, l]) => (
                  <div key={l} style={{ background: 'var(--sup2)', border: '1px solid #EDEDED', borderRadius: 8, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span className="num" style={{ fontSize: 26, fontWeight: 700 }}>{v}</span>
                    <span className="pequeno mudo">{l}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 4 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Resumo por fábrica</h2>
            <span className="pequeno mudo">Clique numa fábrica para ver os produtos</span>
          </div>
          <div className="grade-auto">
            {fabricas.map(({ fornecedor: f, resumo: r }) => (
              <div key={f.id} className="cartao" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700 }}>{f.nome}</h3>
                    <span className="pequeno mudo">{plural(r.n, 'produto', 'produtos')} · {plural(r.familias, 'família', 'famílias')}</span>
                  </div>
                  <Link className="btn btn-sm" to={`/fornecedores/${f.id}`}>Abrir</Link>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <Rosca qtd={r.qtd} tamanho={104} espessura={16} centro={<span style={{ fontSize: 18, fontWeight: 700 }}>{r.pct.certificado}%</span>} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
                    {STATUS_ORDEM.map((s) => (
                      <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="dot" style={{ background: STATUS[s].cor }} />
                        <span style={{ flex: 1 }}>{s === 'certificado' ? 'Certificados' : STATUS[s].label}</span>
                        <b className="num">{r.qtd[s]}</b>
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ borderTop: '1px solid var(--linha2)', paddingTop: 12, fontSize: 12, color: 'var(--texto2)' }}>
                  {plural(r.qtd.certificado, 'certificado emitido', 'certificados emitidos')} · faltam {r.faltam} · atualizado em {dataBR(r.ultima)}
                </div>
              </div>
            ))}
          </div>

          <section className="cartao" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700 }}>Comparativo entre fábricas · produtos por etapa</h2>
              <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--texto2)', flexWrap: 'wrap' }}>
                {STATUS_ORDEM.map((s) => (
                  <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dot" style={{ background: STATUS[s].cor }} />{STATUS[s].label}</span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {fabricas.map(({ fornecedor: f, resumo: r }) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Link to={`/fornecedores/${f.id}`} style={{ width: 130, flex: 'none', fontSize: 13, fontWeight: 600, color: 'var(--texto)', textDecoration: 'none' }}>{f.nome}</Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 2, height: 18, width: `${pct(r.n, maior)}%`, borderRadius: 4, overflow: 'hidden' }}>
                      {STATUS_ORDEM.filter((s) => r.qtd[s]).map((s) => (
                        <div key={s} title={`${f.nome} · ${STATUS[s].label}: ${r.qtd[s]}`} style={{ background: STATUS[s].cor, flex: `${r.qtd[s]} 1 0px` }} />
                      ))}
                    </div>
                  </div>
                  <span className="num pequeno" style={{ width: 96, flex: 'none', textAlign: 'right', color: 'var(--texto2)' }}>{plural(r.n, 'produto', 'produtos')}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
      {exportar && <ExportarModal aoFechar={() => setExportar(false)} />}
    </main>
  )
}

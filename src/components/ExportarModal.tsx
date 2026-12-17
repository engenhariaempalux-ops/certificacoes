import { useMemo, useState } from 'react'
import { Modal } from './Modal'
import { useDados } from '../lib/dados'
import { gerarPdf, textoEmail, type Escopo } from '../lib/exportar'
import { porFornecedor, resumir } from '../lib/resumo'
import { STATUS, STATUS_ORDEM } from '../lib/types'
import { Logo } from './Marca'

/** Gera o PDF de verdade e a mensagem pronta para colar no e-mail. */
export function ExportarModal({ fornecedorId, aoFechar }: { fornecedorId?: string; aoFechar: () => void }) {
  const { dados, produtos } = useDados()
  const [todas, setTodas] = useState(!fornecedorId)
  const [comProdutos, setComProdutos] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [copiado, setCopiado] = useState<'' | 'ok' | 'falhou'>('')

  const escopo: Escopo = useMemo(() => {
    if (todas || !fornecedorId) return { titulo: 'Empalux', fornecedores: dados.fornecedores, produtos, todas: true }
    const f = dados.fornecedores.find((x) => x.id === fornecedorId)!
    return { titulo: f.nome, fornecedores: [f], produtos: produtos.filter((p) => p.fornecedor_id === f.id), todas: false }
  }, [todas, fornecedorId, dados.fornecedores, produtos])

  const base = textoEmail(escopo)
  const [corpoEditado, setCorpo] = useState<string | null>(null)
  const corpo = corpoEditado ?? base.corpo
  const r = resumir(escopo.produtos)
  const linhas = escopo.todas
    ? porFornecedor(escopo.fornecedores, escopo.produtos).map((x) => ({ nome: x.fornecedor.nome, s: x.resumo }))
    : [...new Set(escopo.produtos.map((p) => p.familia))].sort().map((f) => ({ nome: f, s: resumir(escopo.produtos.filter((p) => p.familia === f)) }))

  async function copiar() {
    try {
      await navigator.clipboard.writeText(`Assunto: ${base.assunto}\n\n${corpo}`)
      setCopiado('ok')
    } catch { setCopiado('falhou') }
  }

  return (
    <Modal titulo="Exportar resumo" subtitulo="Relatório em PDF e mensagem pronta para o e-mail, com os números de agora" largo aoFechar={aoFechar}
      rodape={<>
        <span className="pequeno mudo">Baixe o PDF, abra o e-mail e anexe o arquivo.</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={aoFechar}>Fechar</button>
          <button className="btn btn-p" disabled={gerando} onClick={async () => { setGerando(true); try { await gerarPdf(escopo, comProdutos) } finally { setGerando(false) } }}>{gerando ? 'Gerando…' : 'Baixar PDF'}</button>
        </div>
      </>}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 20, background: 'var(--fundo)' }}>
        <div style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span className="secao-rot" style={{ padding: 0 }}>Prévia do PDF</span>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12 }}>
              {fornecedorId && (
                <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="checkbox" checked={todas} onChange={(e) => { setTodas(e.target.checked); setCorpo(null) }} /> Todas as fábricas
                </label>
              )}
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="checkbox" checked={comProdutos} onChange={(e) => setComProdutos(e.target.checked)} /> Incluir lista de produtos
              </label>
            </div>
          </div>
          <div style={{ background: '#fff', border: '1px solid var(--linha)', boxShadow: 'var(--shadow-md)', borderRadius: 4, overflow: 'hidden', padding: '32px 36px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ margin: '-32px -36px 0', padding: '20px 36px', background: 'var(--gradient-brand)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, borderBottom: '4px solid var(--yellow-500)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Logo variante="clara" altura={22} />
                <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>Relatório de certificação de produtos</div>
              </div>
              <div className="pequeno" style={{ textAlign: 'right', color: 'rgba(255,255,255,.8)' }}>{escopo.todas ? 'Todas as fábricas' : `Fábrica: ${escopo.titulo}`}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: 8 }}>
              {([[r.n, 'Produtos'], [r.familias, 'Famílias'], [r.qtd.certificado, 'Certificados emitidos'], [r.faltam, 'Faltam emitir'], [`${r.pct.certificado}%`, 'Certificado']] as const).map(([v, l]) => (
                <div key={l} style={{ border: '1px solid var(--linha)', borderRadius: 8, padding: '8px 10px' }}>
                  <div className="alt num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--texto)' }}>{v}</div>
                  <div style={{ fontSize: 10, color: 'var(--texto2)' }}>{l}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 2, height: 12, borderRadius: 3, overflow: 'hidden' }}>
                {STATUS_ORDEM.filter((s) => r.qtd[s]).map((s) => <div key={s} style={{ background: STATUS[s].cor, flex: `${r.qtd[s]} 1 0px` }} />)}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 10, color: 'var(--texto2)' }}>
                {STATUS_ORDEM.map((s) => <span key={s} style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span className="dot" style={{ background: STATUS[s].cor }} />{STATUS[s].label}: {r.qtd[s]} ({r.pct[s]}%)</span>)}
              </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <thead>
                <tr style={{ background: 'var(--blue-700)', color: '#fff' }}>
                  <th scope="col" style={{ textAlign: 'left', padding: '6px 4px' }}>{escopo.todas ? 'Fábrica' : 'Família'}</th>
                  {['Produtos', 'Produção', 'Laboratório', 'Certificados', 'Faltam', '% cert.'].map((c) => <th key={c} scope="col" style={{ textAlign: 'right', padding: '6px 4px' }}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {linhas.map(({ nome, s }) => (
                  <tr key={nome} style={{ borderBottom: '1px solid var(--linha)' }}>
                    <th scope="row" style={{ textAlign: 'left', padding: '6px 4px', color: 'var(--texto)' }}>{nome}</th>
                    {[s.n, s.qtd.producao, s.qtd.laboratorio, s.qtd.certificado, s.faltam, `${s.pct.certificado}%`].map((v, i) => <td key={i} className="num" style={{ textAlign: 'right', padding: '6px 4px' }}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--blue-900)', fontWeight: 700, color: 'var(--texto)' }}>
                  <td style={{ padding: '6px 4px' }}>{escopo.todas ? 'Empalux (total)' : 'Total'}</td>
                  {[r.n, r.qtd.producao, r.qtd.laboratorio, r.qtd.certificado, r.faltam, `${r.pct.certificado}%`].map((v, i) => <td key={i} className="num" style={{ textAlign: 'right', padding: '6px 4px' }}>{v}</td>)}
                </tr>
              </tfoot>
            </table>
            {comProdutos && <span className="pequeno mudo">+ páginas com a lista completa de produtos {escopo.todas ? 'de cada fábrica' : ''}</span>}
          </div>
        </div>

        <div style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="secao-rot" style={{ padding: 0 }}>Mensagem para e-mail</span>
          <label className="campo">Assunto
            <input className="input" readOnly value={base.assunto} />
          </label>
          <label className="campo">Texto (pode editar antes de copiar)
            <textarea className="input" rows={18} value={corpo} onChange={(e) => setCorpo(e.target.value)} style={{ fontSize: 12 }} />
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button className="btn" onClick={copiar}>{copiado === 'ok' ? 'Copiado ✓' : 'Copiar mensagem'}</button>
            <a className="btn" href={`mailto:?subject=${encodeURIComponent(base.assunto)}&body=${encodeURIComponent(corpo)}`}>Abrir no e-mail</a>
          </div>
          {copiado === 'falhou' && <span className="pequeno mudo">Não deu para copiar automaticamente: selecione o texto e use Ctrl+C.</span>}
        </div>
      </div>
    </Modal>
  )
}

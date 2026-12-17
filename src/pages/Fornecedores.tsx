import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useDados } from '../lib/dados'
import { dataBR, normalizar, pct, plural, resumir } from '../lib/resumo'
import { PRIORIDADE, STATUS, STATUS_ORDEM, type ProdutoCompleto, type Status } from '../lib/types'
import { StatusSelect } from '../components/Rosca'
import { ExportarModal } from '../components/ExportarModal'
import { ProdutoModal } from '../components/ProdutoModal'
import { FornecedorModal } from '../components/FornecedorModal'
import { ImportarModal } from '../components/ImportarModal'
import { api } from '../lib/api'
import { Lux } from '../components/Marca'

type Filtro = 'todos' | Status

export function Fornecedores() {
  const { dados, produtos, mudarStatus, editadosAgora, recarregar } = useDados()
  const { id } = useParams()
  const [busca] = useSearchParams()
  const navegar = useNavigate()
  const focoId = busca.get('produto')

  const [q, setQ] = useState('')
  const [qLocal, setQLocal] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [fechadas, setFechadas] = useState<Set<string>>(new Set())
  const [janela, setJanela] = useState<null | 'exportar' | 'fornecedor' | 'importar' | 'novoProduto' | { editar: ProdutoCompleto }>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const fornecedor = dados.fornecedores.find((f) => f.id === id) ?? dados.fornecedores[0]
  useEffect(() => {
    if (!id && fornecedor) navegar(`/fornecedores/${fornecedor.id}`, { replace: true })
  }, [id, fornecedor, navegar])

  // Ao chegar pela busca: abre a família do produto e rola até ele.
  useEffect(() => {
    if (!focoId) return
    const p = produtos.find((x) => x.id === focoId)
    if (!p) return
    setFiltro('todos')
    setQLocal('')
    setFechadas((s) => { const n = new Set(s); n.delete(p.familia_id); return n })
    const t = setTimeout(() => document.getElementById('p-' + focoId)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80)
    return () => clearTimeout(t)
  }, [focoId, produtos])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  const meus = useMemo(() => produtos.filter((p) => p.fornecedor_id === fornecedor?.id), [produtos, fornecedor])
  const r = resumir(meus)

  // Busca da lateral: fornecedores e produtos de todas as fábricas
  const nq = normalizar(q)
  const achados = nq ? produtos.filter((p) => normalizar(`${p.codigo} ${p.descricao}`).includes(nq)) : []
  const fornVisiveis = nq ? dados.fornecedores.filter((f) => normalizar(f.nome).includes(nq)) : dados.fornecedores

  // Tabela agrupada por família
  const nql = normalizar(qLocal)
  const filtrados = meus.filter((p) => (filtro === 'todos' || p.status === filtro) && (!nql || normalizar(`${p.codigo} ${p.descricao} ${p.familia} ${p.observacao}`).includes(nql)))
  const familias = [...new Map(meus.map((p) => [p.familia_id, p.familia])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR', { numeric: true }))

  async function trocar(p: ProdutoCompleto, s: Status) {
    try { await mudarStatus(p.id, s) } catch (e) { setAviso('Não foi possível salvar: ' + (e as Error).message) }
  }

  async function excluirFornecedor() {
    if (!fornecedor) return
    if (!confirm(`Excluir o fornecedor "${fornecedor.nome}" e todos os ${meus.length} produtos dele? Não dá para desfazer.`)) return
    try {
      await api.excluirFornecedor(fornecedor.id)
      await recarregar()
      navegar('/fornecedores', { replace: true })
    } catch (e) { setAviso((e as Error).message) }
  }

  return (
    <div className="duas-colunas">
      <aside className="lateral">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
          <h2 style={{ fontSize: 18 }}>Fornecedores</h2>
          <button className="btn btn-sm" onClick={() => setJanela('fornecedor')}>+ Novo</button>
        </div>
        <button className="btn btn-sm" onClick={() => setJanela('importar')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21V9" /><path d="m7 14 5-5 5 5" /><path d="M5 3h14" /></svg>
          Importar planilha Excel
        </button>
        <input className="input" type="search" aria-label="Buscar fornecedor ou produto" placeholder="Fornecedor ou produto" value={q} onChange={(e) => setQ(e.target.value)} />
        {nq && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="secao-rot">{achados.length ? `Produtos (${achados.length})` : 'Nenhum produto encontrado'}</span>
            {achados.slice(0, 8).map((p) => (
              <Link key={p.id} className={'item-lat' + (p.id === focoId ? ' ativo' : '')} style={p.id === focoId ? { background: '#FFF6D1' } : undefined}
                to={`/fornecedores/${p.fornecedor_id}?produto=${p.id}`}>
                <span className="l1">{p.codigo}<span className={'chip ' + STATUS[p.status].cls} style={{ fontSize: 11, padding: '2px 8px' }}>{STATUS[p.status].curto}</span></span>
                <span className="pequeno mudo">{p.fornecedor} · {p.familia}</span>
              </Link>
            ))}
            {achados.length > 8 && <span className="pequeno mudo" style={{ padding: '2px 4px' }}>+ {achados.length - 8} produtos · refine a busca</span>}
            <span className="secao-rot" style={{ marginTop: 6 }}>{fornVisiveis.length ? `Fornecedores (${fornVisiveis.length})` : 'Nenhum fornecedor encontrado'}</span>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {fornVisiveis.map((f) => {
            const lista = produtos.filter((p) => p.fornecedor_id === f.id)
            const c = lista.filter((p) => p.status === 'certificado').length
            return (
              <Link key={f.id} to={`/fornecedores/${f.id}`} className={'item-lat' + (f.id === fornecedor?.id ? ' ativo' : '')}>
                <span className="l1">{f.nome}<span className="pequeno mudo" style={{ fontWeight: 500 }}>{pct(c, lista.length)}%</span></span>
                <span className="pequeno mudo">{plural(lista.length, 'produto', 'produtos')} · {plural(c, 'certificado', 'certificados')}</span>
                <span className="mini-trilho"><span style={{ width: `${pct(c, lista.length)}%` }} /></span>
              </Link>
            )
          })}
        </div>
      </aside>

      <main className="conteudo">
        {aviso && <div className="erro" role="alert">{aviso}</div>}
        {!fornecedor ? (
          <div className="cartao vazio">
            <Lux pose="pensando" />
            <h2 style={{ fontSize: 22 }}>Nenhum fornecedor cadastrado</h2>
            <span>Cadastre o primeiro fornecedor ou importe a planilha Excel com todos de uma vez.</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" onClick={() => setJanela('importar')}>Importar Excel</button>
              <button className="btn btn-p" onClick={() => setJanela('fornecedor')}>+ Novo fornecedor</button>
            </div>
          </div>
        ) : (
          <>
            <div className="titulo-pag">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="kicker">Fornecedor</span>
                <h1>{fornecedor.nome}</h1>
                <span className="mudo" style={{ fontSize: 13 }}>
                  {plural(r.familias, 'família', 'famílias')} · {plural(r.n, 'produto', 'produtos')} · atualizado em {dataBR(r.ultima)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-perigo" onClick={excluirFornecedor}>Excluir fornecedor</button>
                <button className="btn" onClick={() => setJanela('exportar')} disabled={!r.n}>Exportar</button>
                <button className="btn btn-p" onClick={() => setJanela('novoProduto')}>+ Novo produto</button>
              </div>
            </div>

            <div className="grade-3">
              {([
                ['producao', 'Em produção', [[r.familiasPor.producao, 'famílias em preparação'], [r.qtd.producao, 'produtos em produção']]],
                ['laboratorio', 'No laboratório', [[r.familiasPor.laboratorio, 'famílias no laboratório'], [r.qtd.laboratorio, 'produtos no laboratório']]],
                ['certificado', 'Certificados', [[r.qtd.certificado, 'certificados emitidos'], [r.faltam, 'faltam emitir']]],
              ] as const).map(([s, rot, nums]) => (
                <div key={s} className="cartao ind">
                  <div className="ind-topo">
                    <span><span className="dot" style={{ background: STATUS[s].cor }} />{rot}</span>
                    <span className="ind-pct num">{r.pct[s]}%</span>
                  </div>
                  <div className="trilho"><div style={{ width: `${r.pct[s]}%`, background: STATUS[s].cor }} /></div>
                  <div className="ind-nums">
                    {nums.map(([v, l]) => <div key={l}><b className="num">{v}</b><span>{l}</span></div>)}
                  </div>
                </div>
              ))}
            </div>

            <div className="cartao" style={{ overflow: 'hidden' }}>
              <div className="barra-tab">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {(['todos', ...STATUS_ORDEM] as Filtro[]).map((k) => (
                    <button key={k} className={'tab' + (filtro === k ? ' ativo' : '')} onClick={() => setFiltro(k)}>
                      {k === 'todos' ? 'Todos' : k === 'certificado' ? 'Certificados' : STATUS[k].label}
                      <span className="pequeno mudo">{k === 'todos' ? r.n : r.qtd[k]}</span>
                    </button>
                  ))}
                </div>
                <input className="input" type="search" style={{ width: 240, height: 34 }} aria-label="Buscar neste fornecedor" placeholder="Buscar neste fornecedor" value={qLocal} onChange={(e) => setQLocal(e.target.value)} />
              </div>
              {!meus.length ? (
                <div className="vazio">
                  <Lux pose="pensando" altura={110} />
                  <span>Este fornecedor ainda não tem produtos.</span>
                  <button className="btn btn-p" onClick={() => setJanela('novoProduto')}>+ Novo produto</button>
                </div>
              ) : !filtrados.length ? (
                <div className="vazio">Nenhum produto encontrado com esse filtro.</div>
              ) : (
                <div className="rolagem">
                  <table className="t">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '20%' }}>Produto</th>
                        <th scope="col" style={{ width: '33%' }}>Descrição</th>
                        <th scope="col" style={{ width: '15%' }}>Atualizado</th>
                        <th scope="col" style={{ width: '20%' }}>Status</th>
                        <th scope="col" style={{ width: '12%' }}>Prioridade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {familias.map(([famId, famNome]) => {
                        const itens = filtrados.filter((p) => p.familia_id === famId).sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }))
                        if (!itens.length) return null
                        const todos = meus.filter((p) => p.familia_id === famId)
                        const fr = resumir(todos)
                        const aberta = !fechadas.has(famId)
                        const topo = todos.reduce((a, p) => (PRIORIDADE[p.prioridade].peso > PRIORIDADE[a].peso ? p.prioridade : a), 'baixa' as ProdutoCompleto['prioridade'])
                        return [
                          <tr key={famId} className="grp">
                            <td>
                              <button className="expandir" aria-expanded={aberta} onClick={() => setFechadas((s) => { const n = new Set(s); if (aberta) n.add(famId); else n.delete(famId); return n })}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5C5C5C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: `rotate(${aberta ? 90 : 0}deg)`, transition: 'transform .15s' }}><path d="m9 6 6 6-6 6" /></svg>
                                {famNome}<span className="mudo" style={{ fontWeight: 500 }}>({itens.length})</span>
                              </button>
                            </td>
                            <td style={{ color: 'var(--texto2)' }}>
                              {fr.qtd.producao} em produção · {fr.qtd.laboratorio} no laboratório · {plural(fr.qtd.certificado, 'certificado', 'certificados')}
                            </td>
                            <td className="num" style={{ color: 'var(--texto2)' }}>{dataBR(fr.ultima)}</td>
                            <td>
                              <div className="pilha" role="img" aria-label={`${fr.qtd.producao} em produção, ${fr.qtd.laboratorio} no laboratório, ${fr.qtd.certificado} certificados`}>
                                {STATUS_ORDEM.filter((s) => fr.qtd[s]).map((s) => <div key={s} style={{ background: STATUS[s].cor, flex: `${fr.qtd[s]} 1 0px` }} />)}
                              </div>
                            </td>
                            <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className={'dot d-' + topo} />{PRIORIDADE[topo].label}</span></td>
                          </tr>,
                          ...(aberta ? itens.map((p) => (
                            <tr key={p.id} id={'p-' + p.id} className={'item' + (p.id === focoId ? ' achado' : '')}>
                              <td><button className="cod" onClick={() => setJanela({ editar: p })} title="Ver e editar produto">{p.codigo}</button></td>
                              <td style={{ color: 'var(--texto2)', padding: p.observacao ? '7px 12px' : undefined, lineHeight: 1.35 }}>
                                {p.descricao || <span className="mudo">—</span>}
                                {p.observacao && <div className="pequeno mudo" style={{ marginTop: 2 }}>Obs.: {p.observacao}</div>}
                              </td>
                              <td>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }} title={p.atualizado_por ? `por ${p.atualizado_por}` : undefined}>
                                  <span className="num" style={{ color: 'var(--texto2)' }}>{dataBR(p.atualizado_em)}</span>
                                  {editadosAgora.has(p.id) && <span className="agora">agora</span>}
                                </span>
                              </td>
                              <td><StatusSelect valor={p.status} rotulo={`Status de ${p.codigo}`} aoMudar={(s) => trocar(p, s)} /></td>
                              <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className={'dot d-' + p.prioridade} />{PRIORIDADE[p.prioridade].label}</span></td>
                            </tr>
                          )) : []),
                        ]
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {janela === 'exportar' && fornecedor && <ExportarModal fornecedorId={fornecedor.id} aoFechar={() => setJanela(null)} />}
      {janela === 'fornecedor' && <FornecedorModal aoFechar={() => setJanela(null)} aoCriar={(id) => { setJanela(null); navegar(`/fornecedores/${id}`) }} />}
      {janela === 'importar' && <ImportarModal fornecedorAtual={fornecedor?.id} aoFechar={() => setJanela(null)} />}
      {janela === 'novoProduto' && fornecedor && <ProdutoModal fornecedorId={fornecedor.id} aoFechar={() => setJanela(null)} />}
      {janela && typeof janela === 'object' && <ProdutoModal fornecedorId={janela.editar.fornecedor_id} produto={janela.editar} aoFechar={() => setJanela(null)} />}
    </div>
  )
}

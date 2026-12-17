import type { Dados, Fornecedor, ProdutoCompleto, Status } from './types'

export const pct = (x: number, n: number) => (n ? Math.round((x / n) * 100) : 0)
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function dataBR(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}
export const hojeBR = () => dataBR(new Date().toISOString())

export const normalizar = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

/** Junta produto + família + fornecedor numa lista só. */
export function completar(d: Dados): ProdutoCompleto[] {
  const fam = new Map(d.familias.map((f) => [f.id, f]))
  const forn = new Map(d.fornecedores.map((f) => [f.id, f]))
  return d.produtos.flatMap((p) => {
    const f = fam.get(p.familia_id)
    const fo = f && forn.get(f.fornecedor_id)
    if (!f || !fo) return []
    return [{ ...p, familia: f.nome, fornecedor_id: fo.id, fornecedor: fo.nome }]
  })
}

export interface Resumo {
  n: number
  familias: number
  qtd: Record<Status, number>
  pct: Record<Status, number>
  familiasPor: Record<Status, number>
  familiasCompletas: number
  faltam: number
  ultima: string | null
}

/** Números de um conjunto de produtos. Famílias são contadas por fornecedor + nome. */
export function resumir(ps: ProdutoCompleto[]): Resumo {
  const qtd: Record<Status, number> = { producao: 0, laboratorio: 0, certificado: 0 }
  const fams = new Map<string, ProdutoCompleto[]>()
  let ultima: string | null = null
  for (const p of ps) {
    qtd[p.status]++
    const k = p.familia_id
    if (!fams.has(k)) fams.set(k, [])
    fams.get(k)!.push(p)
    if (!ultima || p.atualizado_em > ultima) ultima = p.atualizado_em
  }
  const familiasPor = { producao: 0, laboratorio: 0, certificado: 0 } as Record<Status, number>
  let familiasCompletas = 0
  for (const lista of fams.values()) {
    for (const s of ['producao', 'laboratorio', 'certificado'] as Status[]) if (lista.some((p) => p.status === s)) familiasPor[s]++
    if (lista.every((p) => p.status === 'certificado')) familiasCompletas++
  }
  const n = ps.length
  return {
    n,
    familias: fams.size,
    qtd,
    pct: { producao: pct(qtd.producao, n), laboratorio: pct(qtd.laboratorio, n), certificado: pct(qtd.certificado, n) },
    familiasPor,
    familiasCompletas,
    faltam: n - qtd.certificado,
    ultima,
  }
}

export function porFornecedor(fornecedores: Fornecedor[], ps: ProdutoCompleto[]) {
  return fornecedores.map((f) => {
    const lista = ps.filter((p) => p.fornecedor_id === f.id)
    return { fornecedor: f, produtos: lista, resumo: resumir(lista) }
  })
}

// Modo demonstração: dados de exemplo guardados só neste navegador.
// É usado quando o app roda sem as chaves do Supabase (veja o README).
import type { Dados, Familia, Fornecedor, Historico, Prioridade, Produto, Status } from './types'

const CHAVE = 'certificacao-demo-v1'
const uid = () => Math.random().toString(36).slice(2, 10)

function semente(): Dados & { historico: Historico[] } {
  const fornecedores: Fornecedor[] = []
  const familias: Familia[] = []
  const produtos: Produto[] = []
  const base: [string, [string, [string, Status, Prioridade, string][]][]][] = [
    ['Suktop', [
      ['Família 01', [['SK-101', 'producao', 'alta', '2026-12-14'], ['SK-102', 'laboratorio', 'media', '2026-12-12'], ['SK-103', 'certificado', 'baixa', '2026-12-02'], ['SK-104', 'producao', 'media', '2026-12-15']]],
      ['Família 02', [['SK-201', 'laboratorio', 'alta', '2026-12-10'], ['SK-202', 'laboratorio', 'media', '2026-12-10'], ['SK-203', 'certificado', 'media', '2026-11-28']]],
      ['Família 03', [['SK-301', 'producao', 'alta', '2026-12-15'], ['SK-302', 'producao', 'baixa', '2026-12-09'], ['SK-303', 'certificado', 'baixa', '2026-11-20']]],
      ['Família 04', [['SK-401', 'certificado', 'media', '2026-11-18'], ['SK-402', 'producao', 'alta', '2026-12-13'], ['SK-403', 'laboratorio', 'baixa', '2026-12-11'], ['SK-404', 'certificado', 'alta', '2026-11-25']]],
    ]],
    ['Viano', [
      ['Família 01', [['VI-101', 'laboratorio', 'alta', '2026-12-15'], ['VI-102', 'laboratorio', 'media', '2026-12-08'], ['VI-103', 'producao', 'media', '2026-12-11']]],
      ['Família 02', [['VI-201', 'certificado', 'baixa', '2026-11-30'], ['VI-202', 'certificado', 'media', '2026-12-01'], ['VI-203', 'producao', 'alta', '2026-12-14']]],
      ['Família 03', [['VI-301', 'producao', 'baixa', '2026-12-05'], ['VI-302', 'laboratorio', 'media', '2026-12-12']]],
    ]],
    ['Fornecedor 03', [
      ['Família 01', [['F3-101', 'certificado', 'media', '2026-11-22'], ['F3-102', 'certificado', 'baixa', '2026-11-22']]],
      ['Família 02', [['F3-201', 'laboratorio', 'alta', '2026-12-09'], ['F3-202', 'producao', 'media', '2026-12-13']]],
    ]],
  ]
  for (const [nome, fams] of base) {
    const f = { id: uid(), nome }
    fornecedores.push(f)
    for (const [fn, prods] of fams) {
      const fam = { id: uid(), fornecedor_id: f.id, nome: fn }
      familias.push(fam)
      for (const [codigo, status, prioridade, data] of prods) {
        produtos.push({
          id: uid(), familia_id: fam.id, codigo, descricao: 'Descrição do produto ' + codigo,
          status, prioridade, observacao: '', atualizado_em: data + 'T12:00:00Z', atualizado_por: 'demo@empalux',
        })
      }
    }
  }
  return { fornecedores, familias, produtos, historico: [] }
}

let db: ReturnType<typeof semente>
function ler() {
  if (db) return db
  try {
    const salvo = localStorage.getItem(CHAVE)
    db = salvo ? JSON.parse(salvo) : semente()
  } catch {
    db = semente()
  }
  return db
}
function gravar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(db)) } catch { /* sem armazenamento: só em memória */ }
}
const copia = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const espera = () => new Promise((r) => setTimeout(r, 120))

export const demo = {
  async carregar(): Promise<Dados> {
    await espera()
    const d = ler()
    return copia({ fornecedores: d.fornecedores, familias: d.familias, produtos: d.produtos })
  },
  async atualizar(id: string, campos: Partial<Produto>): Promise<Produto> {
    const d = ler()
    const p = d.produtos.find((x) => x.id === id)
    if (!p) throw new Error('Produto não encontrado.')
    const anterior = p.status
    Object.assign(p, campos, { atualizado_em: campos.atualizado_em ?? new Date().toISOString(), atualizado_por: 'voce@demo' })
    if (campos.status && campos.status !== anterior) {
      d.historico.push({ id: Date.now(), produto_id: id, status_anterior: anterior, status_novo: campos.status, alterado_por: 'voce@demo', alterado_em: new Date().toISOString() })
    }
    gravar()
    return copia(p)
  },
  async criarProduto(campos: Omit<Produto, 'id' | 'atualizado_em' | 'atualizado_por'> & { atualizado_em?: string }): Promise<Produto> {
    const d = ler()
    if (d.produtos.some((p) => p.familia_id === campos.familia_id && p.codigo.toLowerCase() === campos.codigo.toLowerCase()))
      throw new Error('Já existe um produto com esse código nessa família.')
    const p: Produto = { id: uid(), atualizado_por: 'voce@demo', ...campos, atualizado_em: campos.atualizado_em ?? new Date().toISOString() }
    d.produtos.push(p)
    d.historico.push({ id: Date.now(), produto_id: p.id, status_anterior: null, status_novo: p.status, alterado_por: 'voce@demo', alterado_em: p.atualizado_em })
    gravar()
    return copia(p)
  },
  async excluirProduto(id: string) {
    const d = ler()
    d.produtos = d.produtos.filter((p) => p.id !== id)
    gravar()
  },
  async criarFornecedor(nome: string): Promise<Fornecedor> {
    const d = ler()
    if (d.fornecedores.some((f) => f.nome.toLowerCase() === nome.trim().toLowerCase())) throw new Error('Já existe um fornecedor com esse nome.')
    const f = { id: uid(), nome: nome.trim() }
    d.fornecedores.push(f)
    gravar()
    return copia(f)
  },
  async excluirFornecedor(id: string) {
    const d = ler()
    const fams = d.familias.filter((f) => f.fornecedor_id === id).map((f) => f.id)
    d.produtos = d.produtos.filter((p) => !fams.includes(p.familia_id))
    d.familias = d.familias.filter((f) => f.fornecedor_id !== id)
    d.fornecedores = d.fornecedores.filter((f) => f.id !== id)
    gravar()
  },
  async criarFamilia(fornecedor_id: string, nome: string): Promise<Familia> {
    const d = ler()
    const f = { id: uid(), fornecedor_id, nome }
    d.familias.push(f)
    gravar()
    return copia(f)
  },
  async historico(produto_id: string): Promise<Historico[]> {
    return copia(ler().historico.filter((h) => h.produto_id === produto_id).reverse())
  },
  reiniciar() {
    db = semente()
    gravar()
  },
}

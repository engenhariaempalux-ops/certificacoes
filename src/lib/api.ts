import { supabase, MODO_DEMO } from './supabase'
import { demo } from './demo'
import type { Dados, Familia, Fornecedor, Historico, Prioridade, Produto, Status } from './types'

export interface NovoProduto {
  fornecedor_id: string
  familia: string
  codigo: string
  descricao: string
  status: Status
  prioridade: Prioridade
  observacao: string
  atualizado_em?: string
}

export interface LinhaImportacao {
  fornecedor: string
  familia: string
  codigo: string
  descricao: string
  status: Status
  prioridade: Prioridade
  observacao: string
  atualizado_em?: string
}

export interface ResultadoImportacao {
  fornecedoresNovos: number
  familiasNovas: number
  produtosNovos: number
  produtosAtualizados: number
}

function erro(e: { message: string } | null) {
  if (e) throw new Error(e.message)
}

async function todos<T>(tabela: string, ordem: string): Promise<T[]> {
  const out: T[] = []
  const passo = 1000
  for (let de = 0; ; de += passo) {
    const { data, error } = await supabase!.from(tabela).select('*').order(ordem).range(de, de + passo - 1)
    erro(error)
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < passo) return out
  }
}

const norm = (s: string) => s.trim().toLowerCase()

export const api = {
  async carregar(): Promise<Dados> {
    if (MODO_DEMO) return demo.carregar()
    const [fornecedores, familias, produtos] = await Promise.all([
      todos<Fornecedor>('fornecedores', 'nome'),
      todos<Familia>('familias', 'nome'),
      todos<Produto>('produtos', 'codigo'),
    ])
    return { fornecedores, familias, produtos }
  },

  async mudarStatus(id: string, status: Status): Promise<Produto> {
    if (MODO_DEMO) return demo.atualizar(id, { status })
    const { data, error } = await supabase!.from('produtos').update({ status }).eq('id', id).select().single()
    erro(error)
    return data as Produto
  },

  async criarFornecedor(nome: string): Promise<Fornecedor> {
    if (MODO_DEMO) return demo.criarFornecedor(nome)
    const { data, error } = await supabase!.from('fornecedores').insert({ nome: nome.trim() }).select().single()
    if (error?.code === '23505') throw new Error('Já existe um fornecedor com esse nome.')
    erro(error)
    return data as Fornecedor
  },

  async excluirFornecedor(id: string): Promise<void> {
    if (MODO_DEMO) return demo.excluirFornecedor(id)
    const { error } = await supabase!.from('fornecedores').delete().eq('id', id)
    erro(error)
  },

  async garantirFamilia(fornecedor_id: string, nome: string, existentes: Familia[]): Promise<Familia> {
    const achou = existentes.find((f) => f.fornecedor_id === fornecedor_id && norm(f.nome) === norm(nome))
    if (achou) return achou
    if (MODO_DEMO) return demo.criarFamilia(fornecedor_id, nome.trim())
    const { data, error } = await supabase!
      .from('familias')
      .upsert({ fornecedor_id, nome: nome.trim() }, { onConflict: 'fornecedor_id,nome' })
      .select()
      .single()
    erro(error)
    return data as Familia
  },

  async salvarProduto(p: NovoProduto, familias: Familia[], id?: string): Promise<Produto> {
    const fam = await api.garantirFamilia(p.fornecedor_id, p.familia, familias)
    const campos = {
      familia_id: fam.id,
      codigo: p.codigo.trim(),
      descricao: p.descricao.trim(),
      status: p.status,
      prioridade: p.prioridade,
      observacao: p.observacao.trim(),
      ...(p.atualizado_em ? { atualizado_em: p.atualizado_em } : {}),
    }
    if (MODO_DEMO) return id ? demo.atualizar(id, campos) : demo.criarProduto(campos)
    const q = id
      ? supabase!.from('produtos').update(campos).eq('id', id)
      : supabase!.from('produtos').insert(campos)
    const { data, error } = await q.select().single()
    if (error?.code === '23505') throw new Error('Já existe um produto com esse código nessa família.')
    erro(error)
    return data as Produto
  },

  async excluirProduto(id: string): Promise<void> {
    if (MODO_DEMO) return demo.excluirProduto(id)
    const { error } = await supabase!.from('produtos').delete().eq('id', id)
    erro(error)
  },

  async historico(produto_id: string): Promise<Historico[]> {
    if (MODO_DEMO) return demo.historico(produto_id)
    const { data, error } = await supabase!
      .from('historico_status')
      .select('*')
      .eq('produto_id', produto_id)
      .order('alterado_em', { ascending: false })
      .limit(50)
    erro(error)
    return (data ?? []) as Historico[]
  },

  /** Cria o que falta e atualiza o que já existe (mesmo fornecedor + família + código). */
  async importar(linhas: LinhaImportacao[], atual: Dados, progresso?: (feito: number) => void): Promise<ResultadoImportacao> {
    const r: ResultadoImportacao = { fornecedoresNovos: 0, familiasNovas: 0, produtosNovos: 0, produtosAtualizados: 0 }
    const fornecedores = [...atual.fornecedores]
    const familias = [...atual.familias]
    const produtos = [...atual.produtos]
    let feito = 0
    for (const l of linhas) {
      let forn = fornecedores.find((f) => norm(f.nome) === norm(l.fornecedor))
      if (!forn) {
        forn = await api.criarFornecedor(l.fornecedor)
        fornecedores.push(forn)
        r.fornecedoresNovos++
      }
      const antes = familias.length
      const fam = await api.garantirFamilia(forn.id, l.familia, familias)
      if (!familias.includes(fam)) familias.push(fam)
      if (familias.length > antes) r.familiasNovas++
      const existente = produtos.find((p) => p.familia_id === fam.id && norm(p.codigo) === norm(l.codigo))
      const salvo = await api.salvarProduto({ ...l, fornecedor_id: forn.id }, familias, existente?.id)
      if (existente) r.produtosAtualizados++
      else {
        produtos.push(salvo)
        r.produtosNovos++
      }
      progresso?.(++feito)
    }
    return r
  },
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import { completar } from './resumo'
import type { Dados, Produto, ProdutoCompleto, Status } from './types'
import { supabase } from './supabase'

interface Ctx {
  dados: Dados
  produtos: ProdutoCompleto[]
  carregando: boolean
  erro: string | null
  recarregar: () => Promise<void>
  mudarStatus: (id: string, status: Status) => Promise<void>
  aplicar: (p: Produto) => void
  editadosAgora: Set<string>
}

const DadosCtx = createContext<Ctx | null>(null)
const VAZIO: Dados = { fornecedores: [], familias: [], produtos: [] }

export function DadosProvider({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<Dados>(VAZIO)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [editadosAgora, setEditados] = useState<Set<string>>(new Set())

  const recarregar = useCallback(async () => {
    try {
      setErro(null)
      setDados(await api.carregar())
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => { recarregar() }, [recarregar])

  // Quando outra pessoa da equipe muda algo, a tela atualiza sozinha.
  useEffect(() => {
    if (!supabase) return
    let t: ReturnType<typeof setTimeout>
    const canal = supabase
      .channel('mudancas')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        clearTimeout(t)
        t = setTimeout(recarregar, 400)
      })
      .subscribe()
    return () => { clearTimeout(t); supabase!.removeChannel(canal) }
  }, [recarregar])

  const aplicar = useCallback((p: Produto) => {
    setDados((d) => {
      const existe = d.produtos.some((x) => x.id === p.id)
      return { ...d, produtos: existe ? d.produtos.map((x) => (x.id === p.id ? p : x)) : [...d.produtos, p] }
    })
    setEditados((s) => new Set(s).add(p.id))
  }, [])

  const mudarStatus = useCallback(async (id: string, status: Status) => {
    const antes = dados.produtos.find((p) => p.id === id)
    if (antes) aplicar({ ...antes, status, atualizado_em: new Date().toISOString() }) // resposta imediata na tela
    try {
      aplicar(await api.mudarStatus(id, status))
    } catch (e) {
      if (antes) setDados((d) => ({ ...d, produtos: d.produtos.map((x) => (x.id === id ? antes : x)) }))
      throw e
    }
  }, [dados.produtos, aplicar])

  const produtos = useMemo(() => completar(dados), [dados])

  return (
    <DadosCtx.Provider value={{ dados, produtos, carregando, erro, recarregar, mudarStatus, aplicar, editadosAgora }}>
      {children}
    </DadosCtx.Provider>
  )
}

export function useDados() {
  const c = useContext(DadosCtx)
  if (!c) throw new Error('useDados fora do DadosProvider')
  return c
}

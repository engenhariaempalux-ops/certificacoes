import type { LinhaImportacao } from './api'
import type { Prioridade, Status } from './types'
import { normalizar } from './resumo'

/** Nomes de coluna aceitos (sem acento, minúsculas). Ajuste aqui se a planilha usar outros. */
const COLUNAS: Record<keyof LinhaImportacao, string[]> = {
  fornecedor: ['fornecedor', 'fabrica', 'fabricante', 'fornecedor/fabrica'],
  familia: ['familia', 'familia de produtos', 'familia do produto', 'linha'],
  codigo: ['codigo', 'cod', 'produto', 'codigo do produto', 'referencia', 'ref', 'sku', 'modelo'],
  descricao: ['descricao', 'descricao do produto', 'nome', 'nome do produto'],
  status: ['status', 'situacao', 'etapa'],
  prioridade: ['prioridade', 'prio'],
  observacao: ['observacao', 'observacoes', 'obs', 'comentario', 'comentarios'],
  atualizado_em: ['data', 'atualizacao', 'ultima atualizacao', 'data de atualizacao', 'atualizado em'],
}

export function lerStatus(v: string): Status | null {
  const s = normalizar(v)
  if (!s) return null
  if (s.includes('cert') || s.includes('emitid') || s.includes('conclu')) return 'certificado'
  if (s.includes('lab') || s.includes('ensaio') || s.includes('teste') || s.includes('enviad')) return 'laboratorio'
  if (s.includes('produ') || s.includes('prepar') || s.includes('fabric') || s.includes('amostra')) return 'producao'
  return null
}

export function lerPrioridade(v: string): Prioridade {
  const s = normalizar(v)
  if (s.startsWith('a') || s === '1' || s.includes('urgente')) return 'alta'
  if (s.startsWith('b') || s === '3') return 'baixa'
  return 'media'
}

function lerData(v: unknown): string | undefined {
  if (v instanceof Date && !isNaN(v.getTime())) return v.toISOString()
  if (typeof v === 'string') {
    const m = v.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/)
    if (m) {
      const ano = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : new Date().getFullYear()
      return new Date(Date.UTC(ano, +m[2] - 1, +m[1], 15)).toISOString()
    }
  }
  return undefined
}

export interface Leitura {
  linhas: LinhaImportacao[]
  avisos: string[]
  colunas: Partial<Record<keyof LinhaImportacao, string>>
  aba: string
}

/** Lê CSV exportado do Excel (separador ; ou ,, com aspas). */
function lerCsv(texto: string): unknown[][] {
  const t = texto.replace(/^\uFEFF/, '')
  const primeira = t.split(/\r?\n/, 1)[0] ?? ''
  const sep = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ';' : ','
  const linhas: string[][] = []
  let linha: string[] = [], cel = '', aspas = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { cel += '"'; i++ }
      else if (c === '"') aspas = false
      else cel += c
    } else if (c === '"') aspas = true
    else if (c === sep) { linha.push(cel); cel = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      linha.push(cel); linhas.push(linha); linha = []; cel = ''
    } else cel += c
  }
  if (cel || linha.length) { linha.push(cel); linhas.push(linha) }
  return linhas
}

export async function lerPlanilha(arquivo: File): Promise<Leitura> {
  let aba = 'CSV'
  let brutas: unknown[][]
  if (/\.csv$/i.test(arquivo.name)) {
    brutas = lerCsv(await arquivo.text())
  } else if (/\.xls$/i.test(arquivo.name)) {
    throw new Error('Arquivos .xls (Excel antigo) não são lidos. No Excel, use Arquivo › Salvar como › Pasta de Trabalho do Excel (.xlsx) e tente de novo.')
  } else {
    const { default: lerXlsx } = await import('read-excel-file/browser')
    const abas = await lerXlsx(arquivo)
    if (!abas.length) throw new Error('A planilha está vazia.')
    aba = abas[0].sheet
    brutas = abas[0].data.map((l) => l.map((c) => c ?? ''))
  }

  // acha a linha de cabeçalho: a primeira que tem "código"/"produto" e pelo menos mais uma coluna conhecida
  let iCab = -1
  let mapa: Partial<Record<keyof LinhaImportacao, number>> = {}
  for (let i = 0; i < Math.min(brutas.length, 15); i++) {
    const m: typeof mapa = {}
    brutas[i].forEach((c, j) => {
      const nome = normalizar(String(c ?? ''))
      for (const [campo, nomes] of Object.entries(COLUNAS) as [keyof LinhaImportacao, string[]][]) {
        if (m[campo] === undefined && nomes.includes(nome)) m[campo] = j
      }
    })
    if (m.codigo !== undefined && Object.keys(m).length >= 2) { iCab = i; mapa = m; break }
  }
  if (iCab < 0) throw new Error('Não encontrei a linha de cabeçalho. A planilha precisa ter pelo menos uma coluna "Código" (ou "Produto") e "Fornecedor".')

  const avisos: string[] = []
  if (mapa.fornecedor === undefined) avisos.push('Sem coluna "Fornecedor": escolha abaixo para qual fornecedor importar.')
  if (mapa.familia === undefined) avisos.push('Sem coluna "Família": os produtos vão para a família "Geral".')
  if (mapa.status === undefined) avisos.push('Sem coluna "Status": todos entram como "Em produção".')

  const cel = (l: unknown[], campo: keyof LinhaImportacao) => (mapa[campo] === undefined ? '' : l[mapa[campo]!])
  const txt = (v: unknown) => (v instanceof Date ? '' : String(v ?? '').trim())
  const linhas: LinhaImportacao[] = []
  brutas.slice(iCab + 1).forEach((l, k) => {
    const codigo = txt(cel(l, 'codigo'))
    if (!codigo) return
    const stTxt = txt(cel(l, 'status'))
    const st = lerStatus(stTxt)
    if (stTxt && !st) avisos.push(`Linha ${iCab + k + 2}: status "${stTxt}" não reconhecido, ficou "Em produção".`)
    linhas.push({
      fornecedor: txt(cel(l, 'fornecedor')),
      familia: txt(cel(l, 'familia')) || 'Geral',
      codigo,
      descricao: txt(cel(l, 'descricao')),
      status: st ?? 'producao',
      prioridade: lerPrioridade(txt(cel(l, 'prioridade'))),
      observacao: txt(cel(l, 'observacao')),
      atualizado_em: lerData(cel(l, 'atualizado_em')),
    })
  })
  const colunas: Leitura['colunas'] = {}
  for (const [campo, j] of Object.entries(mapa) as [keyof LinhaImportacao, number][]) colunas[campo] = String(brutas[iCab][j])
  return { linhas, avisos, colunas, aba }
}

export function baixarModelo() {
  const linhas = [
    ['Fornecedor', 'Família', 'Código', 'Descrição', 'Status', 'Prioridade', 'Data', 'Observação'],
    ['Suktop', 'Família 01', 'SK-101', 'Descrição do produto', 'Em produção', 'Alta', '15/12/2026', 'Email enviado'],
    ['Suktop', 'Família 01', 'SK-102', 'Descrição do produto', 'Laboratório', 'Média', '12/12/2026', ''],
    ['Viano', 'Família 02', 'VI-201', 'Descrição do produto', 'Certificado', 'Baixa', '30/11/2026', ''],
  ]
  const csv = '\uFEFF' + linhas.map((l) => l.map((c) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'Modelo-importacao-certificacao.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

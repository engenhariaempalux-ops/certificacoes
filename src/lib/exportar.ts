import { STATUS, STATUS_ORDEM, PRIORIDADE, type Fornecedor, type ProdutoCompleto } from './types'
import { dataBR, hojeBR, plural, porFornecedor, resumir } from './resumo'

export interface Escopo {
  titulo: string // "Empalux · todas as fábricas" ou o nome da fábrica
  fornecedores: Fornecedor[]
  produtos: ProdutoCompleto[]
  todas: boolean
}

export function textoEmail(e: Escopo) {
  const r = resumir(e.produtos)
  const assunto = e.todas
    ? `Resumo de certificação Empalux · ${hojeBR()}`
    : `Resumo de certificação · ${e.titulo} · ${hojeBR()}`
  const l: string[] = ['Olá,', '', `Segue o resumo atualizado da certificação de produtos em ${hojeBR()}.`, '']
  l.push(e.todas ? 'EMPALUX · ACUMULADO DE TODAS AS FÁBRICAS' : `FÁBRICA ${e.titulo.toUpperCase()}`)
  l.push(`• Produtos: ${r.n} em ${plural(r.familias, 'família', 'famílias')}${e.todas ? ` (${plural(e.fornecedores.length, 'fábrica', 'fábricas')})` : ''}`)
  l.push(`• Certificados emitidos: ${r.qtd.certificado} (${r.pct.certificado}%) · faltam ${r.faltam}`)
  l.push(`• Em produção: ${plural(r.qtd.producao, 'produto', 'produtos')} · ${plural(r.familiasPor.producao, 'família', 'famílias')}`)
  l.push(`• No laboratório: ${plural(r.qtd.laboratorio, 'produto', 'produtos')} · ${plural(r.familiasPor.laboratorio, 'família', 'famílias')}`)
  if (e.todas) {
    l.push('', 'POR FÁBRICA')
    for (const { fornecedor, resumo: s } of porFornecedor(e.fornecedores, e.produtos)) {
      l.push(`• ${fornecedor.nome}: ${s.n} produtos · ${s.qtd.certificado} certificados (${s.pct.certificado}%) · ${s.qtd.producao} em produção · ${s.qtd.laboratorio} no laboratório`)
    }
  }
  l.push('', 'O relatório completo segue em PDF anexo.', '', 'Atenciosamente,')
  return { assunto, corpo: l.join('\n') }
}

const RGB: Record<string, [number, number, number]> = {
  producao: [232, 163, 23], laboratorio: [43, 136, 216], certificado: [46, 158, 68],
}

export async function gerarPdf(e: Escopo, comProdutos: boolean) {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const M = 14
  const r = resumir(e.produtos)

  // Cabeçalho
  doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(27, 27, 27).text('EMPALUX', M, 20)
  doc.setFontSize(11).text('Relatório de certificação de produtos', M, 27)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(74, 74, 74)
  doc.text(`Emitido em ${hojeBR()}`, W - M, 20, { align: 'right' })
  doc.text(e.todas ? 'Todas as fábricas' : `Fábrica: ${e.titulo}`, W - M, 27, { align: 'right' })
  doc.setDrawColor(27, 27, 27).setLineWidth(0.6).line(M, 31, W - M, 31)

  // Números principais
  const tiles: [string, string][] = [
    [String(r.n), 'Produtos'],
    [String(r.familias), 'Famílias'],
    [String(r.qtd.certificado), 'Certificados emitidos'],
    [String(r.faltam), 'Faltam emitir'],
    [`${r.pct.certificado}%`, 'Certificado'],
  ]
  const tw = (W - 2 * M - 4 * 3) / 5
  tiles.forEach(([v, rot], i) => {
    const x = M + i * (tw + 3)
    doc.setDrawColor(220, 220, 220).setLineWidth(0.3).roundedRect(x, 37, tw, 18, 1.5, 1.5)
    doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(27, 27, 27).text(v, x + 4, 46)
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(74, 74, 74).text(rot, x + 4, 51.5)
  })

  // Barra de etapas
  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(27, 27, 27).text('Produtos por etapa', M, 64)
  let x = M
  const bw = W - 2 * M
  for (const s of STATUS_ORDEM) {
    const w = r.n ? (r.qtd[s] / r.n) * bw : 0
    if (w > 0) {
      doc.setFillColor(...RGB[s]).rect(x, 67, Math.max(w - 0.6, 0.3), 5, 'F')
      x += w
    }
  }
  let lx = M
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(60, 60, 60)
  for (const s of STATUS_ORDEM) {
    const t = `${STATUS[s].label}: ${r.qtd[s]} (${r.pct[s]}%)`
    doc.setFillColor(...RGB[s]).circle(lx + 1.3, 77, 1.3, 'F')
    doc.text(t, lx + 4, 78)
    lx += doc.getTextWidth(t) + 12
  }

  // Tabela por fábrica (ou por família, se for uma fábrica só)
  const linhas = e.todas
    ? porFornecedor(e.fornecedores, e.produtos).map(({ fornecedor, resumo: s }) => [
        fornecedor.nome, s.n, s.familias, s.qtd.producao, s.qtd.laboratorio, s.qtd.certificado, s.faltam, `${s.pct.certificado}%`,
      ])
    : [...new Set(e.produtos.map((p) => p.familia))].sort().map((f) => {
        const s = resumir(e.produtos.filter((p) => p.familia === f))
        return [f, s.n, '', s.qtd.producao, s.qtd.laboratorio, s.qtd.certificado, s.faltam, `${s.pct.certificado}%`]
      })
  const cab = [e.todas ? 'Fábrica' : 'Família', 'Produtos', e.todas ? 'Famílias' : '', 'Em produção', 'Laboratório', 'Certificados', 'Faltam', '% cert.']
  autoTable(doc, {
    startY: 86,
    head: [e.todas ? cab : cab.filter((_, i) => i !== 2)],
    body: e.todas ? linhas : linhas.map((l) => l.filter((_, i) => i !== 2)),
    foot: [e.todas
      ? ['Empalux (total)', r.n, r.familias, r.qtd.producao, r.qtd.laboratorio, r.qtd.certificado, r.faltam, `${r.pct.certificado}%`]
      : ['Total', r.n, r.qtd.producao, r.qtd.laboratorio, r.qtd.certificado, r.faltam, `${r.pct.certificado}%`]],
    theme: 'plain',
    margin: { left: M, right: M },
    styles: { fontSize: 8.5, cellPadding: 2.2, halign: 'right', textColor: [27, 27, 27] },
    headStyles: { fontStyle: 'bold', lineWidth: { bottom: 0.4 }, lineColor: [27, 27, 27] },
    footStyles: { fontStyle: 'bold', lineWidth: { top: 0.4 }, lineColor: [27, 27, 27] },
    bodyStyles: { lineWidth: { bottom: 0.1 }, lineColor: [220, 220, 220] },
    columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
    didParseCell: (c) => { if (c.column.index === 0) c.cell.styles.halign = 'left' },
  })

  // Lista de produtos (opcional)
  if (comProdutos) {
    const grupos = e.todas ? porFornecedor(e.fornecedores, e.produtos) : [{ fornecedor: { id: '', nome: e.titulo }, produtos: e.produtos }]
    for (const g of grupos) {
      if (!g.produtos.length) continue
      doc.addPage()
      doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(27, 27, 27).text(`Produtos · ${g.fornecedor.nome}`, M, 18)
      const ord = [...g.produtos].sort((a, b) => a.familia.localeCompare(b.familia) || a.codigo.localeCompare(b.codigo))
      autoTable(doc, {
        startY: 23,
        head: [['Família', 'Código', 'Descrição', 'Status', 'Prioridade', 'Atualizado']],
        body: ord.map((p) => [p.familia, p.codigo, p.descricao, STATUS[p.status].label, PRIORIDADE[p.prioridade].label, dataBR(p.atualizado_em)]),
        theme: 'striped',
        margin: { left: M, right: M },
        styles: { fontSize: 8, cellPadding: 1.8 },
        headStyles: { fillColor: [15, 108, 189] },
      })
    }
  }

  // Rodapé em todas as páginas
  const total = doc.getNumberOfPages()
  for (let i = 1; i <= total; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(110, 110, 110)
    const H = doc.internal.pageSize.getHeight()
    doc.text(`Controle de Certificação · Empalux · gerado em ${hojeBR()}`, M, H - 8)
    doc.text(`Página ${i} de ${total}`, W - M, H - 8, { align: 'right' })
  }

  const nome = `Relatorio-certificacao-${e.todas ? 'Empalux' : e.titulo.replace(/[^\p{L}\p{N}]+/gu, '-')}-${hojeBR().split('/').reverse().join('-')}.pdf`
  doc.save(nome)
}

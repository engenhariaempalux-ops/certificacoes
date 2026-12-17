export type Status = 'producao' | 'laboratorio' | 'certificado'
export type Prioridade = 'alta' | 'media' | 'baixa'

export interface Fornecedor {
  id: string
  nome: string
}

export interface Familia {
  id: string
  fornecedor_id: string
  nome: string
}

export interface Produto {
  id: string
  familia_id: string
  codigo: string
  descricao: string
  status: Status
  prioridade: Prioridade
  observacao: string
  atualizado_em: string
  atualizado_por: string | null
}

export interface Historico {
  id: number
  produto_id: string
  status_anterior: Status | null
  status_novo: Status
  alterado_por: string | null
  alterado_em: string
}

export interface Dados {
  fornecedores: Fornecedor[]
  familias: Familia[]
  produtos: Produto[]
}

/** Produto com o nome da família e do fornecedor já resolvidos. */
export interface ProdutoCompleto extends Produto {
  familia: string
  fornecedor_id: string
  fornecedor: string
}

export const STATUS: Record<Status, { label: string; curto: string; cls: string; cor: string }> = {
  producao: { label: 'Em produção', curto: 'Em produção', cls: 'c-prod', cor: '#E8A317' },
  laboratorio: { label: 'No laboratório', curto: 'Laboratório', cls: 'c-lab', cor: '#2B88D8' },
  certificado: { label: 'Certificado emitido', curto: 'Certificado', cls: 'c-cert', cor: '#2E9E44' },
}
export const STATUS_ORDEM: Status[] = ['producao', 'laboratorio', 'certificado']

export const PRIORIDADE: Record<Prioridade, { label: string; peso: number }> = {
  alta: { label: 'Alta', peso: 3 },
  media: { label: 'Média', peso: 2 },
  baixa: { label: 'Baixa', peso: 1 },
}

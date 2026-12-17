import { useState } from 'react'

/* Arquivos da marca ficam em public/marca/ (copiados da pasta assets/ do design system).
   Se algum arquivo ainda não estiver lá, o app mostra um substituto em texto ou simplesmente omite a imagem. */
export const ARQ = {
  logoClara: '/marca/logo-branca-amarela.png',
  logoAzul: '/marca/logo-azul.png',
  luxAcenando: '/marca/lux-acenando.png',
  luxPensando: '/marca/lux-pensando.png',
}

export function Logo({ variante = 'clara', altura = 28 }: { variante?: 'clara' | 'azul'; altura?: number }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou)
    return <span className="marca-texto" style={{ fontSize: altura * 0.64, color: variante === 'azul' ? 'var(--blue-700)' : undefined }}>EMPALUX</span>
  return <img src={variante === 'clara' ? ARQ.logoClara : ARQ.logoAzul} alt="Empalux" style={{ height: altura }} onError={() => setFalhou(true)} />
}

export function Lux({ pose = 'pensando', className, altura }: { pose?: 'acenando' | 'pensando'; className?: string; altura?: number }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return null
  return (
    <img className={className} src={pose === 'acenando' ? ARQ.luxAcenando : ARQ.luxPensando} alt="" aria-hidden="true"
      style={altura ? { height: altura } : undefined} onError={() => setFalhou(true)} />
  )
}

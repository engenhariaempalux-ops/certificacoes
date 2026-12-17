import { useEffect, useRef, type ReactNode } from 'react'

export function Modal({ titulo, subtitulo, largo, aoFechar, children, rodape }: {
  titulo: string
  subtitulo?: string
  largo?: boolean
  aoFechar: () => void
  children: ReactNode
  rodape?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar() }
    document.addEventListener('keydown', tecla)
    ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not(.fechar)')?.focus()
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = '' }
  }, [aoFechar])

  return (
    <div className="fundo-modal" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar() }}>
      <div ref={ref} className={'modal' + (largo ? ' largo' : '')} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-cab">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <h2>{titulo}</h2>
            {subtitulo && <span className="pequeno mudo">{subtitulo}</span>}
          </div>
          <button className="fechar" onClick={aoFechar} aria-label="Fechar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1B1B1B" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        {children}
        {rodape && <div className="modal-rodape">{rodape}</div>}
      </div>
    </div>
  )
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
// Aceita a chave nova (publishable, sb_publishable_...) ou a antiga (anon)
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

/** Sem as variáveis de ambiente o app abre em modo demonstração, com dados de exemplo. */
export const MODO_DEMO = !url || !key

export const supabase: SupabaseClient | null = MODO_DEMO ? null : createClient(url!, key!)

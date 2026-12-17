import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Sem as variáveis de ambiente o app abre em modo demonstração, com dados de exemplo. */
export const MODO_DEMO = !url || !key

export const supabase: SupabaseClient | null = MODO_DEMO ? null : createClient(url!, key!)

import { createClient } from '@supabase/supabase-js';

const url = (import.meta as any).env?.VITE_SUPABASE_URL as string;
const anonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);

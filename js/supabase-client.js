// Configuración del cliente Supabase para Ferretería Baret
const SUPABASE_URL = 'https://awpbzckvwcsfvvrfeawc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_cZj17z3di8dze8Ips3Bpsw_b5KOyqFo';

var supabaseClient = null;

if (typeof supabase !== 'undefined' && typeof supabase.createClient === 'function') {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false
        }
    });
    window.supabaseClient = supabaseClient;
} else {
    console.warn('Supabase JS SDK no está cargado');
}

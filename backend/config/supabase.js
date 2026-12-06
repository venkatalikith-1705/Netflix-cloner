const { createClient } = require("@supabase/supabase-js");

function createSupabaseClient(accessToken) {
    const url = process.env.SUPABASE_URL?.trim();
    const key = (process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();

    if (!url || !key) {
        const error = new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_KEY.");
        error.status = 503;
        throw error;
    }

    return createClient(url, key, {
        auth: {
            autoRefreshToken: false,
            detectSessionInUrl: false,
            persistSession: false
        },
        global: accessToken
            ? { headers: { Authorization: `Bearer ${accessToken}` } }
            : {}
    });
}

function createSupabaseAdminClient() {
    const url = process.env.SUPABASE_URL?.trim();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!url || !key) {
        const error = new Error("Supabase writes require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
        error.status = 503;
        throw error;
    }

    return createClient(url, key, {
        auth: {
            autoRefreshToken: false,
            detectSessionInUrl: false,
            persistSession: false
        }
    });
}

module.exports = createSupabaseClient;
module.exports.createSupabaseAdminClient = createSupabaseAdminClient;

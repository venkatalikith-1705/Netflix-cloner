const createSupabaseClient = require("../config/supabase");

async function requireUser(req, res, next) {
    const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
    if (!match) return res.status(401).json({ success: false, error: "Authentication required." });

    try {
        const supabase = createSupabaseClient(match[1]);
        const { data, error } = await supabase.auth.getUser(match[1]);
        if (error || !data.user) return res.status(401).json({ success: false, error: "Invalid or expired session." });
        req.supabase = supabase;
        req.user = data.user;
        return next();
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            error: error.status ? error.message : "Authentication failed."
        });
    }
}

module.exports = requireUser;

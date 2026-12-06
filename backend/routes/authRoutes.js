const express = require("express");
const createSupabaseClient = require("../config/supabase");
const requireUser = require("../middleware/auth");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validCredentials(email, password) {
    return typeof email === "string"
        && email.length <= 254
        && emailPattern.test(email)
        && typeof password === "string"
        && password.length >= 8
        && password.length <= 128;
}

router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 80 || !validCredentials(email, password)) {
        return res.status(400).json({ success: false, error: "Provide a name, valid email, and password of at least 8 characters." });
    }

    try {
        const supabase = createSupabaseClient();
        const { data, error } = await supabase.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options: { data: { name: name.trim() } }
        });
        if (error) return res.status(400).json({ success: false, error: error.message });
        return res.status(201).json({
            success: true,
            user: data.user,
            session: data.session,
            message: data.session ? "Registration successful." : "Check your email to confirm your account."
        });
    } catch (error) {
        return res.status(error.status || 500).json({ success: false, error: error.status ? error.message : "Registration failed." });
    }
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};
    if (!validCredentials(email, password)) {
        return res.status(400).json({ success: false, error: "Provide a valid email and password." });
    }

    try {
        const supabase = createSupabaseClient();
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password
        });
        if (error) return res.status(401).json({ success: false, error: error.message });
        return res.json({ success: true, user: data.user, session: data.session });
    } catch (error) {
        return res.status(error.status || 500).json({ success: false, error: error.status ? error.message : "Login failed." });
    }
});

router.get("/me", requireUser, (req, res) => {
    return res.json({
        success: true,
        user: {
            id: req.user.id,
            email: req.user.email,
            name: req.user.user_metadata?.name || ""
        }
    });
});

router.post("/logout", requireUser, async (req, res) => {
    const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
    const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
    const key = (process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();
    if (!match || !url || !key) {
        return res.status(503).json({ success: false, error: "Supabase logout is not configured." });
    }

    try {
        const response = await fetch(`${url}/auth/v1/logout`, {
            method: "POST",
            headers: { apikey: key, Authorization: `Bearer ${match[1]}` }
        });
        if (!response.ok) {
            return res.status(502).json({ success: false, error: "Unable to end the Supabase session." });
        }
        return res.status(204).end();
    } catch (error) {
        console.error("Supabase logout request failed:", error.message);
        return res.status(502).json({ success: false, error: "Unable to end the Supabase session." });
    }
});

module.exports = router;

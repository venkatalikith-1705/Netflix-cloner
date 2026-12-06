const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");

let server;
let baseUrl;

async function reservePort() {
    return new Promise((resolve, reject) => {
        const probe = net.createServer();
        probe.once("error", reject);
        probe.listen(0, "127.0.0.1", () => {
            const { port } = probe.address();
            probe.close((error) => error ? reject(error) : resolve(port));
        });
    });
}

before(async () => {
    const port = await reservePort();
    baseUrl = `http://127.0.0.1:${port}`;
    server = spawn(process.execPath, ["server.js"], {
        cwd: path.join(__dirname, ".."),
        env: { ...process.env, PORT: String(port) },
        stdio: ["ignore", "pipe", "pipe"]
    });

    const startupErrors = [];
    server.stderr.on("data", (chunk) => startupErrors.push(chunk.toString()));
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
        if (server.exitCode !== null) throw new Error(startupErrors.join("") || "Server exited before starting.");
        try {
            const response = await fetch(`${baseUrl}/api/health`);
            if (response.ok) return;
        } catch { }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    server.kill();
    throw new Error(`Server did not start. ${startupErrors.join("")}`);
});

after(() => {
    if (server && server.exitCode === null) server.kill();
});

test("serves the original page and static assets", async () => {
    const page = await fetch(baseUrl);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /STREAM<span>FLIX<\/span>/);
    assert.match(html, /\/css\/style\.css/);
    assert.match(html, /\/js\/script\.js/);

    const [css, script] = await Promise.all([
        fetch(`${baseUrl}/css/style.css`),
        fetch(`${baseUrl}/js/script.js`)
    ]);
    assert.equal(css.status, 200);
    assert.equal(script.status, 200);
    assert.match(await css.text(), /\.navbar/);
    const scriptBody = await script.text();
    assert.match(scriptBody, /const API_BASE = "\/api"/);
    assert.match(scriptBody, /apiRequest\(`\/movies/);
    assert.doesNotMatch(scriptBody, /TMDB_API_KEY|api_key=/);
});

test("health and protected route responses are available", async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.deepEqual(await health.json(), { success: true, status: "ok" });

    const watchlist = await fetch(`${baseUrl}/api/watchlist`);
    assert.equal(watchlist.status, 401);

    const invalidSignup = await fetch(`${baseUrl}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email", password: "short" })
    });
    assert.equal(invalidSignup.status, 400);
});

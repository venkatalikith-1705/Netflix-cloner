
require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const createSupabaseClient = require("./config/supabase");

async function test() {
    try {
        const supabase = createSupabaseClient();
        const { data, error, status } = await supabase
        .from("movies")
        .select("id, title, description, genre, image_url, release_year, rating");

        if (error) {
            console.error(`Supabase query failed (${error.code || status || "unknown"}): ${error.message}`);
            process.exitCode = 1;
            return;
        }
        console.log(`Supabase movies read succeeded: ${(data || []).length} record(s).`);
    } catch (error) {
        console.error(`Supabase connection test failed: ${error.message}`);
        process.exitCode = 1;
    }
}

test();

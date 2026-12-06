
require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_KEY?.trim();

console.log("Project URL:", url);
console.log("Key exists:", Boolean(key));
console.log("Key starts correctly:", key?.startsWith("sb_publishable_"));
console.log("Key length:", key?.length);

const supabase = createClient(url, key);

async function test() {
    const { data, error, status } = await supabase
        .from("movies")
        .select("*")
        .limit(1);

    console.log("HTTP Status:", status);
    console.log("Data:", data);

    if (error) {
        console.log("Error message:", error.message);
        console.log("Error code:", error.code);
        console.log("Error details:", error.details);
        console.log("Error hint:", error.hint);
    } else {
        console.log("SUCCESS! Supabase connected!");
    }
}

test();

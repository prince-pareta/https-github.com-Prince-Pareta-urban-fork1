import { neon } from '@neondatabase/serverless';

export default async (req, context) => {
    // 1. Database Connection Check
    if (!process.env.DATABASE_URL) {
        return new Response("Database URL missing in Netlify Env Vars", { status: 500 });
    }

    const sql = neon(process.env.DATABASE_URL);
    const method = req.method;
    
    // 2. CORS Headers (Security Fixes)
    const headers = {
        "Access-Control-Allow-Origin": "*", // Production mein apni domain daal sakte ho
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS"
    };

    // Pre-flight check for browser
    if (method === "OPTIONS") {
        return new Response("OK", { headers });
    }

    try {
        const url = new URL(req.url);

        // --- GET: Fetch All Products ---
        if (method === "GET") {
            // Hum latest items pehle dikhayenge (ORDER BY id DESC)
            const rows = await sql`SELECT * FROM products ORDER BY id DESC`;
            return new Response(JSON.stringify(rows), { 
                headers: { ...headers, "Content-Type": "application/json" } 
            });
        }

        // --- POST: Add New Product (Admin Only) ---
        if (method === "POST") {
            const body = await req.json();
            // Data validation (fallback values)
            const name = body.name || "Untitled";
            const price = body.price || 0;
            const description = body.description || "";
            const image_url = body.image_url || "https://placehold.co/400";
            const category = body.category || "General";
            const is_veg = body.is_veg !== undefined ? body.is_veg : true;
            const is_popular = body.is_popular !== undefined ? body.is_popular : false;
            const options = body.options || [];

            await sql`
                INSERT INTO products (name, price, description, image_url, category, is_veg, is_popular, options)
                VALUES (${name}, ${price}, ${description}, ${image_url}, ${category}, ${is_veg}, ${is_popular}, ${options})
            `;
            return new Response(JSON.stringify({ success: true, message: "Item added" }), { headers });
        }

        // --- DELETE: Remove Product ---
        if (method === "DELETE") {
            const id = url.searchParams.get('id');
            if (!id) return new Response("ID required", { status: 400, headers });
            
            await sql`DELETE FROM products WHERE id = ${id}`;
            return new Response(JSON.stringify({ success: true, message: "Item deleted" }), { headers });
        }

        return new Response("Method not allowed", { status: 405, headers });

    } catch (error) {
        console.error("API Error:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers });
    }
};

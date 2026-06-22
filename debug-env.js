require("dotenv").config();

console.log("=== DEBUG .env ===");
console.log("CLIENT_ID exists:", !!process.env.GOOGLE_CLIENT_ID);
console.log("CLIENT_ID value:", process.env.GOOGLE_CLIENT_ID ? process.env.GOOGLE_CLIENT_ID.substring(0, 40) + "..." : "UNDEFINED");
console.log("CLIENT_SECRET exists:", !!process.env.GOOGLE_CLIENT_SECRET);
console.log("CLIENT_SECRET value:", process.env.GOOGLE_CLIENT_SECRET ? process.env.GOOGLE_CLIENT_SECRET.substring(0, 40) + "..." : "UNDEFINED");
console.log("ADMIN_EMAILS:", process.env.ADMIN_EMAILS);
console.log("isConfigured:", Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET));

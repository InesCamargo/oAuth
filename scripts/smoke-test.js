const baseUrl = process.env.BASE_URL || "http://localhost:3000";

async function checkEndpoint({ name, path, expectedStatus }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${baseUrl}${path}`, { signal: controller.signal });

    if (response.status !== expectedStatus) {
      throw new Error(
        `${name} falhou: esperado ${expectedStatus}, recebido ${response.status}`
      );
    }

    console.log(`OK ${name} -> ${response.status}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const checks = [
    { name: "Healthcheck", path: "/api/health", expectedStatus: 200 },
    { name: "Sessao anonima", path: "/api/me", expectedStatus: 401 },
    { name: "Admin anonimo", path: "/api/admin/users", expectedStatus: 401 },
    { name: "Rota API inexistente", path: "/api/nao-existe", expectedStatus: 404 }
  ];

  try {
    for (const check of checks) {
      await checkEndpoint(check);
    }

    console.log("\nSmoke test concluido com sucesso.");
  } catch (error) {
    console.error("\nSmoke test falhou:", error.message);
    process.exit(1);
  }
}

main();

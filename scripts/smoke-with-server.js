const { spawn } = require("node:child_process");

const baseUrl = process.env.BASE_URL || "http://localhost:3000";
const healthUrl = `${baseUrl}/api/health`;

async function isServerUp() {
  try {
    const response = await fetch(healthUrl);
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForServer(timeoutMs = 20000, intervalMs = 500) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    if (await isServerUp()) return true;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  return false;
}

function runSmoke() {
  return new Promise((resolve, reject) => {
    const smoke = spawn(process.execPath, ["scripts/smoke-test.js"], {
      stdio: "inherit",
      env: { ...process.env, BASE_URL: baseUrl }
    });

    smoke.on("error", reject);
    smoke.on("exit", (code) => {
      if (code === 0) return resolve();
      return reject(new Error(`Smoke test finalizou com codigo ${code}`));
    });
  });
}

async function main() {
  let serverProcess;

  try {
    const alreadyRunning = await isServerUp();

    if (!alreadyRunning) {
      serverProcess = spawn(process.execPath, ["server.js"], {
        stdio: "inherit",
        env: process.env
      });

      serverProcess.on("error", (error) => {
        console.error("Falha ao iniciar servidor:", error.message);
      });

      const ready = await waitForServer();
      if (!ready) {
        throw new Error("Servidor nao ficou pronto a tempo para o smoke test.");
      }
    }

    await runSmoke();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (serverProcess && !serverProcess.killed) {
      serverProcess.kill("SIGTERM");
    }
  }
}

main();

const BASE_URL = "http://localhost:3000";

async function main(): Promise<void> {
  console.log("=== Issue Bridge — Example ===\n");

  console.log("--- Health Check ---");
  const health = await fetch(`${BASE_URL}/health`);
  console.log(`Status: ${health.status}`);
  console.log(JSON.stringify(await health.json(), null, 2));

  console.log("\n--- Create Issue from Feedback ---");
  const res = await fetch(`${BASE_URL}/api/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      feedback:
        "When using factory mode to build a REST API, the sandbox crashes after about 2 minutes. The error log shows: process exited with code 137 (OOM killed). Tested with GPT-4o model via the Telegram bot.",
    }),
  });

  console.log(`Status: ${res.status}`);
  console.log(JSON.stringify(await res.json(), null, 2));
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});

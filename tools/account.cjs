const assert = require("node:assert/strict");
const origin = new URL(process.argv[2] || "http://localhost:8787").origin;
(async () => {
  const guest = await fetch(origin + "/api/account");
  assert.equal((await guest.json()).user, "");
  for (const [data, status] of [
    [{}, 400],
    [{ token: "invalid" }, 401],
  ]) {
    const result = await fetch(origin + "/api/auth/finish", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    assert.equal(result.status, status);
    assert.equal(result.headers.get("set-cookie"), null);
  }
})();

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { webcrypto, randomBytes } from "node:crypto";
test("Build opens with the chosen code and rejects a wrong code", async () => {
  const dir = mkdtempSync(join(tmpdir(), "sales-demo-"));
  try {
    for (const file of ["data", "assets", "vendor", "src", "build.mjs"])
      cpSync(file, join(dir, file), { recursive: true });
    const password = randomBytes(24).toString("hex");
    execFileSync(process.execPath, ["build.mjs"], {
      cwd: dir,
      env: { ...process.env, ACCESS_CODE: password },
    });
    const bin = readFileSync(join(dir, "dist/catalog.bin"));
    const open = async (code) => {
      const api = webcrypto.subtle;
      const raw = await api.importKey(
        "raw",
        Buffer.from(code),
        "PBKDF2",
        false,
        ["deriveKey"],
      );
      const key = await api.deriveKey(
        {
          name: "PBKDF2",
          hash: "SHA-256",
          iterations: 600000,
          salt: bin.subarray(0, 16),
        },
        raw,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"],
      );
      return Buffer.from(
        await api.decrypt(
          { name: "AES-GCM", iv: bin.subarray(16, 28) },
          key,
          bin.subarray(28),
        ),
      );
    };
    assert.deepEqual(await open(password), readFileSync("data/projects.json"));
    await assert.rejects(open("incorrect code"));
    assert.equal(bin.includes(password), false);
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
});

import {
  readFileSync as read,
  writeFileSync as write,
  cpSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { randomBytes, pbkdf2Sync, createCipheriv } from "node:crypto";
const code = (process.env.ACCESS_CODE || read(0, "utf8")).trim();
if (code.length < 7)
  throw Error("Use a unique access code of at least 7 characters");
const salt = randomBytes(16),
  iv = randomBytes(12);
const cipher = createCipheriv(
  "aes-256-gcm",
  pbkdf2Sync(code, salt, 600000, 32, "sha256"),
  iv,
);
const encrypted = Buffer.concat([
  salt,
  iv,
  cipher.update(read("data/projects.json")),
  cipher.final(),
  cipher.getAuthTag(),
]);
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const dir of ["src", "assets", "vendor"])
  cpSync(dir, dir === "src" ? "dist" : "dist/" + dir, { recursive: true });
write("dist/catalog.bin", encrypted);

import { createAuthClient } from "@neondatabase/auth";

async function main() {
  const email = process.env.ADMIN_EMAIL ?? process.argv[2];
  const password = process.env.ADMIN_PASSWORD ?? process.argv[3];
  const name = process.argv[4] ?? "Admin";
  if (!email || !password) {
    console.error("Usage: tsx scripts/create-admin.ts <email> <password> [name]");
    process.exit(1);
  }
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    console.error("NEON_AUTH_BASE_URL is not set");
    process.exit(1);
  }
  const auth = createAuthClient(baseUrl);
  const { error } = await auth.signUp.email({ email, password, name, callbackURL: baseUrl });
  if (error) {
    console.error("Could not create admin:", error.message ?? error);
    process.exit(1);
  }
  console.log(`Admin account created for ${email}.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });

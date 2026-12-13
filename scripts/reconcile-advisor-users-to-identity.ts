/**
 * Reconciles legacy Advisor `users` rows with Anclora Identity accounts.
 *
 * Why: Advisor keys every record on the stable Identity subject. A profile that
 * pre-dates Identity has a different id for the same verified email, and the
 * OIDC callback refuses to merge them automatically.
 *
 *   npm run identity:users:plan                      # read-only report (default)
 *   npm run identity:users:apply                     # re-key every reconcilable profile
 *   npm run identity:users:apply -- --email a@b.test # re-key one profile only
 *
 * Env (protected local environment, never committed):
 *   DATABASE_URL           Advisor Neon database (read/write only with --apply)
 *   IDENTITY_DATABASE_URL  Anclora Identity database (always read-only here)
 *
 * Each profile is re-keyed in its own transaction: create the row with the
 * Identity subject, repoint every foreign key that references users.id, verify
 * the per-table counts are unchanged and nothing still references the old id,
 * then delete the old row. Any mismatch rolls that profile back.
 */
import { loadEnvConfig } from "@next/env";
import { Client } from "pg";
import { planReconciliation, type AdvisorUserRow, type IdentityUserRow } from "../src/lib/auth/identity/reconcile-users";

loadEnvConfig(process.cwd());

type Fk = { tbl: string; col: string };

function mask(email: string): string {
  const [name, domain = ""] = email.split("@");
  return `${name.slice(0, 2)}***@${domain}`;
}

async function countRefs(db: Client, fks: Fk[], id: string): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const fk of fks) {
    const { rows } = await db.query(`SELECT count(*)::int AS n FROM ${fk.tbl} WHERE ${fk.col} = $1`, [id]);
    if (rows[0].n) counts[`${fk.tbl}.${fk.col}`] = rows[0].n;
  }
  return counts;
}

async function rekey(db: Client, fks: Fk[], oldId: string, newId: string, email: string): Promise<Record<string, number>> {
  await db.query("BEGIN");
  try {
    const old = await db.query("SELECT id, email FROM public.users WHERE id = $1 FOR UPDATE", [oldId]);
    if (old.rowCount !== 1 || old.rows[0].email.trim().toLowerCase() !== email) throw new Error("profile changed since the plan");
    if ((await db.query("SELECT 1 FROM public.users WHERE id = $1", [newId])).rowCount) throw new Error("target id already exists");

    const before = await countRefs(db, fks, oldId);
    // Free the unique email, clone the row under the Identity subject, then repoint references.
    await db.query("UPDATE public.users SET email = 'reconciling-' || id || '@invalid.local' WHERE id = $1", [oldId]);
    await db.query(
      `INSERT INTO public.users
         SELECT (jsonb_populate_record(null::public.users, to_jsonb(u) || jsonb_build_object('id', $2::text, 'email', $3::text))).*
           FROM public.users u WHERE u.id = $1`,
      [oldId, newId, old.rows[0].email],
    );
    for (const fk of fks) await db.query(`UPDATE ${fk.tbl} SET ${fk.col} = $2 WHERE ${fk.col} = $1`, [oldId, newId]);

    const left = await countRefs(db, fks, oldId);
    if (Object.keys(left).length) throw new Error(`references left on the old id: ${JSON.stringify(left)}`);
    const after = await countRefs(db, fks, newId);
    if (JSON.stringify(after) !== JSON.stringify(before)) throw new Error("reference counts changed");

    await db.query("DELETE FROM public.users WHERE id = $1", [oldId]);
    await db.query("COMMIT");
    return after;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  const apply = process.argv.includes("--apply");
  const emailArg = process.argv.indexOf("--email");
  const onlyEmail = emailArg > -1 ? process.argv[emailArg + 1]?.trim().toLowerCase() : undefined;
  if (emailArg > -1 && !onlyEmail) throw new Error("--email needs a value");
  if (!process.env.DATABASE_URL || !process.env.IDENTITY_DATABASE_URL) {
    throw new Error("Set DATABASE_URL (Advisor) and IDENTITY_DATABASE_URL (Identity) in the protected local environment");
  }

  const identityDb = new Client({ connectionString: process.env.IDENTITY_DATABASE_URL });
  const advisorDb = new Client({ connectionString: process.env.DATABASE_URL });
  await identityDb.connect();
  await advisorDb.connect();
  try {
    await identityDb.query("SET default_transaction_read_only = on");
    if (!apply) await advisorDb.query("SET default_transaction_read_only = on");

    const advisor = (await advisorDb.query<AdvisorUserRow>("SELECT id, email, is_active FROM public.users WHERE email IS NOT NULL")).rows;
    const identity = (await identityDb.query<IdentityUserRow>(
      "SELECT id, email_normalized AS email, email_verified_at IS NOT NULL AS verified, status = 'ACTIVE' AS active FROM identity_users",
    )).rows;
    const actions = planReconciliation(advisor, identity).filter((a) => !onlyEmail || a.email === onlyEmail);

    const summary: Record<string, number> = {};
    for (const action of actions) {
      const key = action.kind === "skip" ? `skip:${action.reason}` : action.kind;
      summary[key] = (summary[key] ?? 0) + 1;
    }
    for (const action of actions) {
      if (action.kind === "linked" || action.kind === "no_identity") continue;
      console.log(`${action.kind === "skip" ? `SKIP (${action.reason})` : "RECONCILE"}  ${mask(action.email)}`);
    }

    if (apply) {
      const fks = (await advisorDb.query<Fk>(
        `SELECT c.conrelid::regclass::text AS tbl, a.attname AS col
           FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
          WHERE c.contype = 'f' AND c.confrelid = 'public.users'::regclass AND cardinality(c.conkey) = 1`,
      )).rows;
      let done = 0;
      for (const action of actions) {
        if (action.kind !== "reconcile") continue;
        try {
          const moved = await rekey(advisorDb, fks, action.oldId, action.newId, action.email);
          done += 1;
          console.log(`DONE       ${mask(action.email)} references moved: ${JSON.stringify(moved)}`);
        } catch (error) {
          console.error(`ROLLED BACK ${mask(action.email)}: ${error instanceof Error ? error.message : "unknown error"}`);
          process.exitCode = 1;
        }
      }
      summary.applied = done;
    }

    console.log(JSON.stringify({ mode: apply ? "apply" : "plan", advisorProfiles: advisor.length, ...summary }, null, 2));
    if (!apply) console.log("Nothing was changed. Review the list, then re-run with --apply (optionally --email <address>).");
  } finally {
    await identityDb.end();
    await advisorDb.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Advisor user reconciliation failed");
  process.exitCode = 1;
});

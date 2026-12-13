import { planReconciliation } from "../../src/lib/auth/identity/reconcile-users";

let failures = 0;
function assert(value: boolean, message: string): void {
  if (!value) { console.error(`FAIL: ${message}`); failures++; } else console.log(`PASS: ${message}`);
}

const idn = (id: string, email: string, over: Partial<{ verified: boolean; active: boolean }> = {}) => ({ id, email, verified: true, active: true, ...over });
const adv = (id: string, email: string, is_active: boolean | null = true) => ({ id, email, is_active });

const kinds = (a: ReturnType<typeof adv>[], i: ReturnType<typeof idn>[]) => planReconciliation(a, i).map((x) => (x.kind === "skip" ? `skip:${x.reason}` : x.kind));

assert(kinds([adv("a", "U@x.test")], [idn("b", "u@x.test")])[0] === "reconcile", "same email with a different id is reconciled case-insensitively");
assert(kinds([adv("a", "u@x.test")], [idn("a", "u@x.test")])[0] === "linked", "matching ids are already linked");
assert(kinds([adv("a", "u@x.test")], [])[0] === "no_identity", "profiles without Identity account are left alone");
assert(kinds([adv("a", "u@x.test")], [idn("b", "u@x.test", { verified: false })])[0] === "skip:identity_unverified", "unverified Identity email never takes a profile");
assert(kinds([adv("a", "u@x.test")], [idn("b", "u@x.test", { active: false })])[0] === "skip:identity_inactive", "inactive Identity account is skipped");
assert(kinds([adv("a", "u@x.test", false)], [idn("b", "u@x.test")])[0] === "skip:advisor_inactive", "deactivated Advisor profile is not reactivated by reconciliation");
assert(kinds([adv("a", "u@x.test"), adv("c", "U@x.test")], [idn("b", "u@x.test")]).every((k) => k === "skip:advisor_duplicate_email"), "duplicate Advisor emails require manual review");
assert(kinds([adv("a", "u@x.test"), adv("b", "other@x.test")], [idn("b", "u@x.test")])[0] === "skip:identity_id_taken", "Identity id already used by another Advisor profile is a conflict");

if (failures > 0) { console.error(`${failures} reconcile test(s) failed`); process.exit(1); }
console.log("Identity reconcile planner tests passed");

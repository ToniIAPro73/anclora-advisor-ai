export type AdvisorUserRow = { id: string; email: string; is_active: boolean | null };
export type IdentityUserRow = { id: string; email: string; verified: boolean; active: boolean };

export type ReconcileAction =
  | { kind: "linked"; email: string }
  | { kind: "reconcile"; email: string; oldId: string; newId: string }
  | { kind: "no_identity"; email: string; oldId: string }
  | { kind: "skip"; email: string; oldId: string; reason: "identity_unverified" | "identity_inactive" | "advisor_duplicate_email" | "identity_id_taken" | "advisor_inactive" };

const norm = (email: string) => email.trim().toLowerCase();

/**
 * Classifies Advisor profiles against Identity accounts by normalized email.
 * Only verified, active Identity accounts are ever linked, so an unverified
 * signup can never take over a legacy profile.
 */
export function planReconciliation(advisor: AdvisorUserRow[], identity: IdentityUserRow[]): ReconcileAction[] {
  const identityByEmail = new Map(identity.map((user) => [norm(user.email), user]));
  const advisorIds = new Map(advisor.map((user) => [user.id, norm(user.email)]));
  const emailCounts = new Map<string, number>();
  for (const user of advisor) emailCounts.set(norm(user.email), (emailCounts.get(norm(user.email)) ?? 0) + 1);

  return advisor.map((user): ReconcileAction => {
    const email = norm(user.email);
    const match = identityByEmail.get(email);
    if (!match) return { kind: "no_identity", email, oldId: user.id };
    if (match.id === user.id) return { kind: "linked", email };
    const skip = (reason: Extract<ReconcileAction, { kind: "skip" }>["reason"]): ReconcileAction => ({ kind: "skip", email, oldId: user.id, reason });
    if ((emailCounts.get(email) ?? 0) > 1) return skip("advisor_duplicate_email");
    if (user.is_active === false) return skip("advisor_inactive");
    if (!match.verified) return skip("identity_unverified");
    if (!match.active) return skip("identity_inactive");
    const holder = advisorIds.get(match.id);
    if (holder !== undefined) return skip("identity_id_taken");
    return { kind: "reconcile", email, oldId: user.id, newId: match.id };
  });
}

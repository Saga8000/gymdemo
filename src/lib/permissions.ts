import type { Role } from "./types";

// Blueprint section 3. In this demo these rules only shape the UI;
// Phase 1 must enforce the same table on the server with requireRole().
export const RANK: Record<Role, number> = { MEMBER: 0, STAFF: 1, ADMIN: 2, OWNER: 3, SUPER_ADMIN: 4 };

const MIN = {
  "members.edit": "STAFF",
  "members.delete": "ADMIN",
  "payments.record": "STAFF",
  "reminders.send": "STAFF",
  "dashboard.view": "ADMIN",
  "export": "ADMIN",
  "plans.edit": "ADMIN",
  "users.manage": "ADMIN",
  "settings.edit": "ADMIN",
} as const satisfies Record<string, Role>;

export type Action = keyof typeof MIN;

export const can = (role: Role | undefined, action: Action) => !!role && RANK[role] >= RANK[MIN[action]];

/** A user can never manage or grant a role equal to or above their own. */
export const outranks = (actor: Role, target: Role) => RANK[actor] > RANK[target];

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super admin",
  OWNER: "Owner",
  ADMIN: "Admin",
  STAFF: "Staff",
  MEMBER: "Member",
};

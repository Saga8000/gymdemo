"use client";

import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHead } from "@/components/admin/Shell";
import { Avatar, Button, Card, Confirm, Drawer, Field, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { dateTime } from "@/lib/format";
import { ROLE_LABEL, outranks } from "@/lib/permissions";
import { addUser, updateUser, useDB, useSession } from "@/lib/store";
import type { Role, User } from "@/lib/types";

const GRANTABLE: Role[] = ["ADMIN", "STAFF"];
const CAN_DO: Partial<Record<Role, string>> = {
  OWNER: "Everything, including adding and removing admins",
  ADMIN: "Everything except managing other admins and the owner",
  STAFF: "Add and edit members, record payments, send reminders",
};

function AccessForm({ roles, onClose }: { roles: Role[]; onClose: () => void }) {
  const db = useDB()!;
  const [role, setRole] = useState<Role>("STAFF");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const email = String(f.get("email")).trim().toLowerCase();
    const errs = {
      name: name.length < 2 ? "Enter their name." : undefined,
      email: !/^\S+@\S+\.\S+$/.test(email) ? "Enter their email address." : db.users.some((u) => u.email === email) ? "Someone already signs in with this email." : undefined,
    };
    setErrors(errs);
    if (errs.name || errs.email) return;
    addUser({ name, email, role });
    toast(`${name} now has ${ROLE_LABEL[role].toLowerCase()} access`);
    onClose();
  };
  return (
    <Drawer open onClose={onClose} title="Give access" footer={<><Button variant="quiet" onClick={onClose}>Cancel</Button><Button type="submit" form="user-form">Give access</Button></>}>
      <form id="user-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Full name" error={errors.name}>{(p) => <input {...p} name="name" maxLength={80} className="field" autoFocus />}</Field>
        <Field label="Email" error={errors.email}>{(p) => <input {...p} name="email" type="email" maxLength={120} className="field" />}</Field>
        <Field label="Role" hint={CAN_DO[role]}>{(p) => <select {...p} value={role} onChange={(e) => setRole(e.target.value as Role)} className="field">{roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>}</Field>
      </form>
    </Drawer>
  );
}

export default function Team() {
  const db = useDB()!;
  const me = useSession()!;
  const [adding, setAdding] = useState(false);
  const [revoke, setRevoke] = useState<User | null>(null);
  const roles = GRANTABLE.filter((r) => outranks(me.role, r));

  return (
    <>
      <PageHead title="Team access" text="You can manage anyone whose role is below yours."><Button onClick={() => setAdding(true)}><UserPlus size={17} aria-hidden />Give access</Button></PageHead>
      <Card className="overflow-hidden">
        <ul className="divide-y divide-white/10">
          {db.users.map((u) => {
            const mine = outranks(me.role, u.role);
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
                <div className={cx("flex min-w-[230px] flex-1 items-center gap-3", !u.active && "opacity-50")}>
                  <Avatar name={u.name} />
                  <div className="min-w-0"><p className="font-medium">{u.name}{u.id === me.userId && <span className="ml-2 font-normal text-muted">You</span>}</p><p className="truncate text-sm text-muted">{u.email}</p></div>
                </div>
                <p className={cx("hidden flex-1 text-[15px] text-muted lg:block", !u.active && "opacity-50")}>{u.active ? CAN_DO[u.role] : "Can't sign in"}</p>
                {mine && u.active ? (
                  <select aria-label={`Role for ${u.name}`} value={u.role} onChange={(e) => { updateUser(u.id, { role: e.target.value as Role }); toast(`${u.name} is now ${ROLE_LABEL[e.target.value as Role].toLowerCase()}`); }} className="field !w-32">
                    {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                ) : (
                  <p className="w-32 px-3.5 text-[15px]">{ROLE_LABEL[u.role]}</p>
                )}
                <div className="w-36 text-right">
                  {mine && (u.active
                    ? <Button size="sm" variant="ghost" onClick={() => setRevoke(u)}>Remove access</Button>
                    : <Button size="sm" variant="quiet" onClick={() => { updateUser(u.id, { active: true }); toast(`${u.name} can sign in again`); }}>Restore access</Button>)}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="mt-4 overflow-hidden">
        <h2 className="px-5 py-4 text-lg font-semibold">Activity</h2>
        {db.audit.length ? (
          <ul className="max-h-[400px] divide-y divide-white/10 overflow-y-auto border-t border-white/10">
            {db.audit.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3"><p><span className="font-medium">{a.action}</span>{a.target && <span className="text-muted">: {a.target}</span>}</p><p className="text-sm text-muted">{a.actor}, {dateTime(a.createdAt)}</p></li>
            ))}
          </ul>
        ) : <p className="px-5 pb-5 text-muted">Payments, deletions and role changes are recorded here as they happen.</p>}
      </Card>

      {adding && <AccessForm roles={roles} onClose={() => setAdding(false)} />}
      <Confirm open={!!revoke} onClose={() => setRevoke(null)} title={`Remove access for ${revoke?.name}?`} action="Remove access" body="They won't be able to sign in. You can restore their access later." onConfirm={() => { if (revoke) { updateUser(revoke.id, { active: false }); toast(`${revoke.name} no longer has access`); } }} />
    </>
  );
}

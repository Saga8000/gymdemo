"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useState, type FormEvent, type ReactNode } from "react";
import { Button, Field, Modal, btn } from "@/components/ui";
import { LiftButton } from "@/components/ui/lift";
import { phonePretty, toE164 } from "@/lib/format";
import { addEnquiry } from "@/lib/store";

const Ctx = createContext<(interest?: string) => void>(() => {});
/** Opens the trial form. Pass what the visitor was looking at so the gym knows. */
export const useTrial = () => useContext(Ctx);

export function TrialProvider({ children }: { children: ReactNode }) {
  const [interest, setInterest] = useState<string | null>(null);
  const [done, setDone] = useState<{ name: string; phone: string } | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const open = useCallback((i = "Free trial session") => {
    setDone(null);
    setErrors({});
    setInterest(i);
  }, []);
  const close = () => setInterest(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const phone = toE164(String(f.get("phone")));
    const errs = {
      name: name.length < 2 ? "Enter your name so the front desk knows who to expect." : undefined,
      phone: phone ? undefined : "Enter a 10-digit mobile number.",
    };
    setErrors(errs);
    if (errs.name || !phone) return;
    addEnquiry({ name, phone, interest: interest! });
    setDone({ name: name.split(" ")[0], phone });
  };

  return (
    <Ctx.Provider value={open}>
      {children}
      <Modal open={interest !== null} onClose={close} title={done ? "Request received" : "Book a free trial"}>
        {done ? (
          <div>
            <p className="display text-3xl">See you soon, {done.name}.</p>
            <p className="mt-4 leading-relaxed text-muted">The front desk will message {phonePretty(done.phone)} to agree a time. Bring indoor shoes and a water bottle.</p>
            <p className="mt-6 rounded-lg bg-white/5 p-4 text-sm leading-relaxed text-muted">
              This is a demo, so no message goes out. Your request is now on the owner&rsquo;s dashboard.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/login" className={btn("primary")}>See it as the owner</Link>
              <Button variant="quiet" onClick={close}>Close</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <p className="leading-relaxed text-muted">One session with a coach, about an hour. You don&rsquo;t need any experience.</p>
            <div className="rounded-lg bg-white/5 px-4 py-3 text-[15px]">
              <span className="text-muted">You&rsquo;re asking about: </span>{interest}
            </div>
            <Field label="Your name" error={errors.name}>{(p) => <input {...p} name="name" autoComplete="name" maxLength={80} className="field" autoFocus />}</Field>
            <Field label="Mobile number" error={errors.phone} hint="We'll use it once, to agree a time.">{(p) => <input {...p} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" className="field" />}</Field>
            <LiftButton type="submit" className="w-full">Book a free trial</LiftButton>
          </form>
        )}
      </Modal>
    </Ctx.Provider>
  );
}

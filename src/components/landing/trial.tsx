"use client";

import { createContext, useCallback, useContext, useState, type FormEvent, type ReactNode } from "react";
import { useOrgName } from "@/components/brand";
import { Button, Field, Modal } from "@/components/ui";
import { LiftButton, LiftLink } from "@/components/ui/lift";
import { GYM } from "@/config/gym";
import { phonePretty, toE164 } from "@/lib/format";
import { addEnquiry } from "@/lib/store";

const Ctx = createContext<(interest?: string) => void>(() => {});
/** Opens the contact form. Pass what the visitor was looking at so it goes in the WhatsApp message. */
export const useTrial = () => useContext(Ctx);

export function TrialProvider({ children }: { children: ReactNode }) {
  const [interest, setInterest] = useState<string | null>(null);
  const [done, setDone] = useState<{ name: string; link: string } | null>(null);
  const gym = useOrgName();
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
    const text = `Hi ${gym}!\n\nName: ${name}\nContact number: ${phonePretty(phone)}\nI'm asking about: ${interest}`;
    const link = `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(link, "_blank", "noopener");
    setDone({ name: name.split(" ")[0], link });
  };

  return (
    <Ctx.Provider value={open}>
      {children}
      <Modal open={interest !== null} onClose={close} title={done ? "Almost done" : "Message us on WhatsApp"}>
        {done ? (
          <div>
            <p className="display text-3xl">Now press send, {done.name}.</p>
            <p className="mt-4 leading-relaxed text-muted">Your message is ready in WhatsApp. Once you send it, the front desk will reply there.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LiftLink href={done.link} target="_blank" rel="noopener" size="md">Open WhatsApp again</LiftLink>
              <Button variant="quiet" onClick={close}>Close</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <p className="leading-relaxed text-muted">Fill in your name and number, and WhatsApp will open with your message written for you.</p>
            <div className="rounded-lg bg-white/5 px-4 py-3 text-[15px]">
              <span className="text-muted">You&rsquo;re asking about: </span>{interest}
            </div>
            <Field label="Your name" error={errors.name}>{(p) => <input {...p} name="name" autoComplete="name" maxLength={80} className="field" autoFocus />}</Field>
            <Field label="Mobile number" error={errors.phone} hint="So the front desk can reach you.">{(p) => <input {...p} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" className="field" />}</Field>
            <LiftButton type="submit" className="w-full">Continue on WhatsApp</LiftButton>
          </form>
        )}
      </Modal>
    </Ctx.Provider>
  );
}

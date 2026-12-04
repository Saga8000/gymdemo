import type { BusinessType } from "@/lib/types";

export const TYPES: Record<BusinessType, { label: string; person: string; people: string; plan: string }> = {
  gym: { label: "Gym", person: "Member", people: "Members", plan: "Membership" },
  tuition: { label: "Tuition centre", person: "Student", people: "Students", plan: "Course" },
  clinic: { label: "Clinic", person: "Patient", people: "Patients", plan: "Package" },
};

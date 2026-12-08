import { z } from "zod";

const cleanPhone = (val: string) => val.replace(/[\s\-()]/g, "");

export const phoneSchema = z
  .string()
  .transform(cleanPhone)
  .refine((v) => /^(\+?\d{10,14})$/.test(v), {
    message: "Enter a valid 10 to 14 digit mobile number",
  });

export const emergencyContactInputSchema = z.object({
  name: z.string().trim().min(2, "Contact name is required").max(80),
  relationship: z.string().trim().min(2, "Relationship is required").max(40),
  mobile: phoneSchema,
  priority: z.coerce.number().int().min(1).max(5),
  whatsapp_enabled: z.boolean().optional().default(true),
});

export const visibilitySettingsSchema = z.object({
  show_owner_name: z.boolean().default(true),
  show_vehicle_number: z.boolean().default(true),
  show_phone_numbers: z.boolean().default(true),
  mask_phone_digits: z.boolean().default(false),
  show_whatsapp_buttons: z.boolean().default(true),
  show_blood_group: z.boolean().default(true),
  show_city_state: z.boolean().default(true),
});

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(100),
  mobile: phoneSchema,
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  owner_name: z.string().trim().min(2, "Vehicle owner name is required").max(100),
  registration_number: z
    .string()
    .trim()
    .min(4, "Registration number is required")
    .max(25)
    .transform((s) => s.toUpperCase()),
  model: z.string().trim().min(2, "Vehicle model is required").max(80),
  vehicle_type: z.string().trim().min(2, "Vehicle type is required").max(40),
  blood_group: z.string().trim().max(10).optional().or(z.literal("")),
  emergency_instructions: z.string().trim().max(300).optional().or(z.literal("")),
  plan_slug: z.enum(["basic", "premium", "family"]),
  payment_method: z.enum(["upi", "cash"]),
  transaction_ref: z.string().trim().max(80).optional().or(z.literal("")),
  coupon_code: z.string().trim().max(40).optional().or(z.literal("")),
  shipping_address: z.string().trim().max(250).optional().or(z.literal("")),
  contacts: z.array(emergencyContactInputSchema).min(1, "At least 1 emergency contact is required").max(5),
  visibility: visibilitySettingsSchema.optional(),
});

export const customerLoginSchema = z.object({
  identifier: z.string().trim().min(3, "Mobile number or email is required"),
  password: z.string().min(1, "Password is required"),
});

export const adminLoginSchema = z.object({
  identifier: z.string().trim().min(2, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
});

export const vehicleCreateSchema = z.object({
  owner_name: z.string().trim().min(2).max(100),
  registration_number: z
    .string()
    .trim()
    .min(4)
    .max(25)
    .transform((s) => s.toUpperCase()),
  model: z.string().trim().min(2).max(80),
  vehicle_type: z.string().trim().min(2).max(40),
  blood_group: z.string().trim().max(10).optional().or(z.literal("")),
  emergency_instructions: z.string().trim().max(300).optional().or(z.literal("")),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  email: z.string().trim().email().optional().or(z.literal("")),
  visibility: visibilitySettingsSchema,
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  mobile: z.string().trim().max(20).optional().or(z.literal("")),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

export const qrReportSchema = z.object({
  report_type: z.enum(["damaged", "incorrect", "unresponsive", "other"]),
  notes: z.string().trim().min(5, "Please provide a brief description").max(500),
  reporter_contact: z.string().trim().max(80).optional().or(z.literal("")),
});

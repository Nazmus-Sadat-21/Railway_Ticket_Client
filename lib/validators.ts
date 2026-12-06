import { z } from "zod"

/**
 * Form rules for sign-up and login. The API checks the same rules again
 * (railway-server/src/validators/auth.js); keep the two files in step.
 */

/** "+880 1712-345678" and "01712345678" both become "01712345678". */
export function normalizeBdPhone(value: string) {
  return value.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "")
}

export const usernameRules = z
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(20, "Use 20 characters or fewer.")
  .regex(/^[a-zA-Z0-9_]+$/, "Use only letters, numbers and underscores.")

export const phoneRules = z
  .string()
  .transform(normalizeBdPhone)
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, "Enter an 11-digit mobile number, like 01712345678."))

export const registerSchema = z
  .object({
    username: usernameRules,
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
    phone: phoneRules,
    image: z.string().optional(),
    password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer."),
    confirmPassword: z.string().min(1, "Enter the password again."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "The passwords don't match.",
    path: ["confirmPassword"],
  })

export type RegisterInput = z.input<typeof registerSchema>
export type RegisterValues = z.output<typeof registerSchema>

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username."),
  password: z.string().min(1, "Enter your password."),
})

export type LoginValues = z.infer<typeof loginSchema>

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

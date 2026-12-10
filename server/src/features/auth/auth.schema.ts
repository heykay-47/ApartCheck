import { z } from 'zod'

export const passwordSchema = z.string().refine((value) => {
  const bytes = Buffer.byteLength(value, 'utf8')
  return bytes >= 12 && bytes <= 72
}, 'Password must be between 12 and 72 UTF-8 bytes.')

export const bootstrapSchema = z.strictObject({
  society: z.strictObject({
    name: z.string().trim().min(1, 'Enter the society name.'),
    address: z.string().trim().min(1, 'Enter the address.'),
  }),
  admin: z.strictObject({
    name: z.string().trim().min(1, 'Enter the administrator name.'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address.')
      .transform((value) => value.toLowerCase()),
    phone: z
      .string()
      .trim()
      .regex(
        /^\+[1-9]\d{7,14}$/,
        'Enter the phone number in international format, such as +14155550100.',
      ),
    password: passwordSchema,
  }),
})

export const loginSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .transform((value) => value.toLowerCase()),
  password: z.string(),
})

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string(),
  newPassword: passwordSchema,
})

export type BootstrapInput = z.infer<typeof bootstrapSchema>

import { z } from 'zod'

export const societyUpdateSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter the society name.'),
    address: z.string().trim().min(1, 'Enter the address.'),
  })
  .strict()

export type SocietyUpdate = z.infer<typeof societyUpdateSchema>

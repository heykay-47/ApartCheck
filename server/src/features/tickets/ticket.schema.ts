import { z } from 'zod'
import { ticketStatuses } from './ticket.model.js'

const reason = z
  .string()
  .trim()
  .min(3, 'Enter a reason of at least 3 characters.')
  .max(1000, 'Keep the reason to 1,000 characters or fewer.')

export const ticketCreateSchema = z
  .object({
    unitId: z.string().trim().min(1, 'Choose a unit.'),
    assetId: z.string().trim().min(1, 'Choose an asset.').nullable().optional(),
    title: z
      .string()
      .trim()
      .min(3, 'Enter a title of at least 3 characters.')
      .max(120, 'Keep the title to 120 characters or fewer.'),
    description: z
      .string()
      .trim()
      .min(10, 'Enter a description of at least 10 characters.')
      .max(2000, 'Keep the description to 2,000 characters or fewer.'),
  })
  .strict()

export const ticketListSchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(25),
    status: z.enum(ticketStatuses).optional(),
    search: z.string().trim().max(120).optional(),
  })
  .strict()

const requiredPhotoCount = z
  .number({ error: 'Choose how many photos are required, from 0 to 5.' })
  .int('Choose how many photos are required, from 0 to 5.')
  .min(0, 'Choose how many photos are required, from 0 to 5.')
  .max(5, 'Choose how many photos are required, from 0 to 5.')
export const ticketAssignmentSchema = z
  .object({
    technicianId: z.string().trim().min(1, 'Choose a technician.'),
    requiredPhotoCount,
  })
  .strict()
export const ticketPhotoRequirementSchema = z
  .object({ requiredPhotoCount })
  .strict()
export const ticketStartWorkSchema = z.object({}).strict()
export const ticketSubmitSchema = z
  .object({
    completionSummary: z
      .string()
      .trim()
      .min(10, 'Enter a completion summary of at least 10 characters.')
      .max(2000, 'Keep the completion summary to 2,000 characters or fewer.'),
  })
  .strict()
export const ticketReturnSchema = z.object({ reason }).strict()
export const ticketReopenSchema = z.object({ reason }).strict()
export const ticketCancelSchema = z.object({ reason }).strict()

export const eligibleTechnicianSchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(25),
    search: z.string().trim().max(120).optional(),
  })
  .strict()

export const assetTicketListSchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(25),
  })
  .strict()

export type TicketCreateInput = z.infer<typeof ticketCreateSchema>
export type TicketListInput = z.infer<typeof ticketListSchema>
export type TicketAssignmentInput = z.infer<typeof ticketAssignmentSchema>
export type TicketPhotoRequirementInput = z.infer<
  typeof ticketPhotoRequirementSchema
>
export type TicketSubmitInput = z.infer<typeof ticketSubmitSchema>
export type TicketReturnInput = z.infer<typeof ticketReturnSchema>
export type TicketReopenInput = z.infer<typeof ticketReopenSchema>
export type TicketCancelInput = z.infer<typeof ticketCancelSchema>
export type EligibleTechnicianInput = z.infer<typeof eligibleTechnicianSchema>
export type AssetTicketListInput = z.infer<typeof assetTicketListSchema>

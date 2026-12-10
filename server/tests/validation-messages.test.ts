import { describe, expect, it } from 'vitest'
import { assetCreateSchema } from '../src/features/assets/asset.schema.js'
import { bootstrapSchema } from '../src/features/auth/auth.schema.js'
import { societyUpdateSchema } from '../src/features/societies/society.schema.js'
import {
  ticketAssignmentSchema,
  ticketCreateSchema,
  ticketReturnSchema,
  ticketSubmitSchema,
} from '../src/features/tickets/ticket.schema.js'
import { unitCreateSchema } from '../src/features/units/unit.schema.js'
import { userCreateSchema } from '../src/features/users/user.schema.js'

type Schema = {
  safeParse: (value: unknown) => {
    error?: { issues: { path: PropertyKey[]; message: string }[] }
  }
}

function messages(schema: Schema, value: unknown) {
  return Object.fromEntries(
    (schema.safeParse(value).error?.issues ?? []).map((issue) => [
      issue.path.join('.'),
      issue.message,
    ]),
  )
}

describe('validation messages name the field and the correction', () => {
  it('covers every form-backed schema', () => {
    expect(
      messages(unitCreateSchema, { building: ' ', floor: '', unitNumber: '' }),
    ).toEqual({
      building: 'Enter the building.',
      floor: 'Enter the floor.',
      unitNumber: 'Enter the unit number.',
    })
    expect(
      messages(userCreateSchema, {
        name: '',
        email: 'x',
        phone: '1',
        role: 'owner',
      }),
    ).toEqual({
      name: 'Enter the name.',
      email: 'Enter a valid email address.',
      phone:
        'Enter the phone number in international format, such as +14155550100.',
      role: 'Choose a role: admin, resident, or technician.',
    })
    expect(
      messages(assetCreateSchema, {
        name: '',
        category: 'roof',
        locationDescription: '',
        installDate: 'soon',
      }),
    ).toEqual({
      name: 'Enter the asset name.',
      category: 'Choose a category: lift, plumbing, or electrical.',
      locationDescription: 'Enter the location.',
      installDate: 'Enter a valid install date.',
    })
    expect(
      messages(ticketCreateSchema, { unitId: '', title: 'a', description: '' }),
    ).toEqual({
      unitId: 'Choose a unit.',
      title: 'Enter a title of at least 3 characters.',
      description: 'Enter a description of at least 10 characters.',
    })
    expect(
      messages(ticketAssignmentSchema, {
        technicianId: '',
        requiredPhotoCount: 9,
      }),
    ).toEqual({
      technicianId: 'Choose a technician.',
      requiredPhotoCount: 'Choose how many photos are required, from 0 to 5.',
    })
    expect(messages(ticketSubmitSchema, { completionSummary: 'done' })).toEqual(
      {
        completionSummary:
          'Enter a completion summary of at least 10 characters.',
      },
    )
    expect(messages(ticketReturnSchema, { reason: 'x' })).toEqual({
      reason: 'Enter a reason of at least 3 characters.',
    })
    expect(messages(societyUpdateSchema, { name: '', address: '' })).toEqual({
      name: 'Enter the society name.',
      address: 'Enter the address.',
    })
    expect(
      messages(bootstrapSchema, {
        society: { name: '', address: '' },
        admin: { name: '', email: 'x', phone: '1', password: 'long-enough-pw' },
      }),
    ).toEqual({
      'society.name': 'Enter the society name.',
      'society.address': 'Enter the address.',
      'admin.name': 'Enter the administrator name.',
      'admin.email': 'Enter a valid email address.',
      'admin.phone':
        'Enter the phone number in international format, such as +14155550100.',
    })
  })
})

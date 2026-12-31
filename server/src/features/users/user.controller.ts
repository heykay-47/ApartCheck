import type {
  TemporaryCredentialResponse,
  UserListResponse,
  UserResponse,
} from '@apartcheck/contracts'
import type { RequestHandler } from 'express'
import type { JsonHandler } from '../../http/json-handler.js'
import {
  userCreateSchema,
  userListSchema,
  userSelfUpdateSchema,
  userStatusSchema,
  userUpdateSchema,
} from './user.schema.js'
import { UserService } from './user.service.js'

const id = (request: Parameters<RequestHandler>[0]) =>
  typeof request.params.id === 'string' ? request.params.id : ''

export const listUsers: JsonHandler<UserListResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json(
      await UserService.list(
        request.actor.societyId,
        userListSchema.parse(request.query),
      ),
    )
  } catch (error) {
    next(error)
  }
}

export const createUser: JsonHandler<TemporaryCredentialResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response
      .status(201)
      .json(
        await UserService.create(
          request.actor.societyId,
          userCreateSchema.parse(request.body),
        ),
      )
  } catch (error) {
    next(error)
  }
}

export const updateUser: JsonHandler<UserResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json(
      await UserService.update(
        request.actor.societyId,
        id(request),
        userUpdateSchema.parse(request.body),
      ),
    )
  } catch (error) {
    next(error)
  }
}

export const setUserStatus: JsonHandler<UserResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json(
      await UserService.setStatus(
        request.actor.societyId,
        id(request),
        userStatusSchema.parse(request.body).active,
      ),
    )
  } catch (error) {
    next(error)
  }
}

export const resetUserPassword: JsonHandler<
  TemporaryCredentialResponse
> = async (request, response, next) => {
  try {
    response.json(
      await UserService.resetPassword(request.actor.societyId, id(request)),
    )
  } catch (error) {
    next(error)
  }
}

export const updateSelf: JsonHandler<UserResponse> = async (
  request,
  response,
  next,
) => {
  try {
    response.json(
      await UserService.updateSelf(
        request.actor.societyId,
        request.actor.userId,
        userSelfUpdateSchema.parse(request.body),
      ),
    )
  } catch (error) {
    next(error)
  }
}

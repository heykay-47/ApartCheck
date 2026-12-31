import type { Request, RequestHandler } from 'express'

export type JsonHandler<ResponseBody> = RequestHandler<
  Request['params'],
  ResponseBody
>

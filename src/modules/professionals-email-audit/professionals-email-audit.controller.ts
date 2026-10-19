// modules/professionals-email-audit/professionals-email-audit.controller.ts
//
// New, read-only admin feature (no legacy route to run parallel to), mounted directly at
// '/users_email_audit_v2' in routes/admin_panel.js. Every route sits behind the "Users" access
// type, same id as the sibling professionals-audit module.
import express, { Router, Request, Response } from 'express'
const { validationResult } = require('express-validator')
const { requireAdminAccess } = require('../../../middleware/authorization')
import { arrangeValidation } from '@ultimez-interview/coinpedia-backend-library/validation'
import { asyncRoute } from '../../../middleware/asyncRoute'
import { getEmailAuditOverview, listDuplicateProfessionals, listProfessionalsByEmail, normalizeListParams } from './professionals-email-audit.service'
import { emailAuditListValidation, emailAuditOverviewValidation } from './professionals-email-audit.validation'

export const professionalsEmailAuditRouter: Router = express.Router()

const USERS_ACCESS_TYPE_IDS = [1]

professionalsEmailAuditRouter.use(requireAdminAccess(USERS_ACCESS_TYPE_IDS))

function rejectInvalidRequest(req: Request, res: Response): boolean {
  const errObj = arrangeValidation(validationResult(req))
  if (Object.keys(errObj).length === 0) return false
  res.json({ status: false, message: errObj })
  return true
}

professionalsEmailAuditRouter.get(
  '/overview',
  emailAuditOverviewValidation,
  asyncRoute('Professionals email audit overview.', async (req: Request, res: Response) => {
    if (rejectInvalidRequest(req, res)) return
    res.json(await getEmailAuditOverview(req.query.refresh === '1'))
  }),
)

professionalsEmailAuditRouter.get(
  '/with_email/:skip/:limit',
  emailAuditListValidation,
  asyncRoute('Professionals with email list.', async (req: Request, res: Response) => {
    if (rejectInvalidRequest(req, res)) return
    const params = normalizeListParams(req.params.skip, req.params.limit, req.query.search, req.query.refresh)
    res.json(await listProfessionalsByEmail('with_email', params))
  }),
)

professionalsEmailAuditRouter.get(
  '/without_email/:skip/:limit',
  emailAuditListValidation,
  asyncRoute('Professionals without email list.', async (req: Request, res: Response) => {
    if (rejectInvalidRequest(req, res)) return
    const params = normalizeListParams(req.params.skip, req.params.limit, req.query.search, req.query.refresh)
    res.json(await listProfessionalsByEmail('without_email', params))
  }),
)

professionalsEmailAuditRouter.get(
  '/duplicates/:skip/:limit',
  emailAuditListValidation,
  asyncRoute('Professionals duplicate email list.', async (req: Request, res: Response) => {
    if (rejectInvalidRequest(req, res)) return
    const params = normalizeListParams(req.params.skip, req.params.limit, req.query.search, req.query.refresh)
    res.json(await listDuplicateProfessionals(params))
  }),
)

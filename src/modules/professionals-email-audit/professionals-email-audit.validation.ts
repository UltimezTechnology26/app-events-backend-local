// src/modules/professionals-email-audit/professionals-email-audit.validation.ts
const { param, query } = require('express-validator')

export const MAX_SEARCH_LENGTH = 100
export const MAX_PAGE_LIMIT = 100

export const emailAuditListValidation = [
  param('skip').isInt({ min: 0 }).withMessage('The skip field must be a non-negative integer.'),
  param('limit').isInt({ min: 1, max: MAX_PAGE_LIMIT }).withMessage(`The limit field must be between 1 and ${MAX_PAGE_LIMIT}.`),
  query('search').optional().isString().isLength({ max: MAX_SEARCH_LENGTH }).withMessage(`The search field can have at most ${MAX_SEARCH_LENGTH} characters.`),
  query('refresh').optional().isIn(['0', '1']).withMessage('The refresh field must be 0 or 1.'),
]

export const emailAuditOverviewValidation = [
  query('refresh').optional().isIn(['0', '1']).withMessage('The refresh field must be 0 or 1.'),
]

/**
 * INS Solar Business Management Software — Subsidy Routes
 */

import { Router, Request, Response, NextFunction } from 'express';
import {
  createSubsidySchema,
  updateSubsidySchema,
  updateSubsidyStatusSchema,
  recordSanctionSchema,
  recordDisbursementSchema,
  uploadApplicationDocumentSchema,
  reviewApplicationDocumentSchema,
  subsidyFilterSchema
} from '@ins-solar/shared';
import { SubsidyService } from '../services/subsidyService.js';
import { requireAuth, requireEmployee, requirePermission } from '../middleware/authorize.js';
import { sendSuccess } from '../utils/responseEnvelope.js';
import { AppError } from '../errors/AppError.js';

export const subsidyRouter = Router();

subsidyRouter.use(requireAuth);
subsidyRouter.use(requireEmployee);

/**
 * GET /api/v1/subsidies
 * List subsidy applications with bounded filtering, pagination, and sorting.
 */
subsidyRouter.get(
  '/',
  requirePermission('subsidy:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = subsidyFilterSchema.safeParse(req.query);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const result = await SubsidyService.listApplications(parseResult.data);
      return sendSuccess(req, res, result);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/import-csv
 * Bulk import 32-column PM Surya Ghar CSV (supports dryRun preview).
 */
subsidyRouter.post(
  '/import-csv',
  requirePermission('subsidy:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { csvText, dryRun } = req.body || {};
      if (typeof csvText !== 'string' || !csvText.trim()) {
        return next(AppError.validation('csvText (non-empty string) is required.'));
      }
      const user = req.session.user!;
      const result = await SubsidyService.importPmSuryaGharCsv(
        csvText,
        { userId: user.userId },
        Boolean(dryRun)
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies
 * Create a new government subsidy application with atomic sequence number.
 */
subsidyRouter.post(
  '/',
  requirePermission('subsidy:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = createSubsidySchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId: (req.headers['x-correlation-id'] as string) || `req-${Date.now()}`
      };

      const application = await SubsidyService.createApplication(parseResult.data, user, context);
      return sendSuccess(req, res, application, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/subsidies/:id
 * Retrieve a specific subsidy application by ID.
 */
subsidyRouter.get(
  '/:id',
  requirePermission('subsidy:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const application = await SubsidyService.getApplicationById(req.params.id as string);
      return sendSuccess(req, res, application);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/v1/subsidies/:id
 * Update details of a subsidy application.
 */
subsidyRouter.patch(
  '/:id',
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = updateSubsidySchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId: (req.headers['x-correlation-id'] as string) || `req-${Date.now()}`
      };

      const application = await SubsidyService.updateApplication(
        req.params.id as string,
        parseResult.data,
        user,
        context
      );
      return sendSuccess(req, res, application);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/v1/subsidies/:id/status
 * Perform validated status transition with required document verification gate.
 */
subsidyRouter.patch(
  '/:id/status',
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = updateSubsidyStatusSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId: (req.headers['x-correlation-id'] as string) || `req-${Date.now()}`
      };

      const application = await SubsidyService.transitionStatus(
        req.params.id as string,
        parseResult.data,
        user,
        context
      );
      return sendSuccess(req, res, application);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/import-csv
 * Bulk import 32-column PM Surya Ghar CSV (supports dryRun preview).
 */
subsidyRouter.post(
  '/import-csv',
  requirePermission('subsidy:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { csvText, dryRun } = req.body || {};
      if (typeof csvText !== 'string' || !csvText.trim()) {
        return next(AppError.validation('csvText (non-empty string) is required.'));
      }
      const user = req.session.user!;
      const result = await SubsidyService.importPmSuryaGharCsv(
        csvText,
        { userId: user.userId },
        Boolean(dryRun)
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/:id/sanction
 * Record official sanction with approved amount invariant verification.
 */
subsidyRouter.post(
  ['/:id/sanction', '/:id/sanctions'],
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = recordSanctionSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId: (req.headers['x-correlation-id'] as string) || `req-${Date.now()}`
      };

      const application = await SubsidyService.recordSanction(
        req.params.id as string,
        parseResult.data,
        user,
        context
      );
      return sendSuccess(req, res, application);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/import-csv
 * Bulk import 32-column PM Surya Ghar CSV (supports dryRun preview).
 */
subsidyRouter.post(
  '/import-csv',
  requirePermission('subsidy:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { csvText, dryRun } = req.body || {};
      if (typeof csvText !== 'string' || !csvText.trim()) {
        return next(AppError.validation('csvText (non-empty string) is required.'));
      }
      const user = req.session.user!;
      const result = await SubsidyService.importPmSuryaGharCsv(
        csvText,
        { userId: user.userId },
        Boolean(dryRun)
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/:id/disbursements
 * Record partial or full disbursement with idempotency protection and balance invariant.
 */
subsidyRouter.post(
  '/:id/disbursements',
  requirePermission('subsidy:disburse'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = recordDisbursementSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId: (req.headers['x-correlation-id'] as string) || `req-${Date.now()}`
      };

      const application = await SubsidyService.recordDisbursement(
        req.params.id as string,
        parseResult.data,
        user,
        context
      );
      return sendSuccess(req, res, application, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/subsidies/:id/disbursements/summary
 * Retrieve balance summary (requested, approved, disbursed, remaining).
 */
subsidyRouter.get(
  '/:id/disbursements/summary',
  requirePermission('subsidy:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const summary = await SubsidyService.getDisbursementSummary(req.params.id as string);
      return sendSuccess(req, res, summary);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/import-csv
 * Bulk import 32-column PM Surya Ghar CSV (supports dryRun preview).
 */
subsidyRouter.post(
  '/import-csv',
  requirePermission('subsidy:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { csvText, dryRun } = req.body || {};
      if (typeof csvText !== 'string' || !csvText.trim()) {
        return next(AppError.validation('csvText (non-empty string) is required.'));
      }
      const user = req.session.user!;
      const result = await SubsidyService.importPmSuryaGharCsv(
        csvText,
        { userId: user.userId },
        Boolean(dryRun)
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/:id/documents
 * Attach document evidence with private storageKey boundary.
 */
subsidyRouter.post(
  '/:id/documents',
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = uploadApplicationDocumentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const doc = await SubsidyService.uploadDocument(
        req.params.id as string,
        parseResult.data,
        user
      );
      return sendSuccess(req, res, doc, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/v1/subsidies/:id/documents/:docId/review
 * Review application document (ACCEPT / REJECT / RESUBMISSION_REQUIRED).
 */
subsidyRouter.patch(
  '/:id/documents/:docId/review',
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = reviewApplicationDocumentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const doc = await SubsidyService.reviewDocument(
        req.params.id as string,
        req.params.docId as string,
        parseResult.data,
        user
      );
      return sendSuccess(req, res, doc);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/subsidies/:id/documents/:docId/access
 * Retrieve short-lived authorized access URL for private document evidence.
 */
subsidyRouter.get(
  '/:id/documents/:docId/access',
  requirePermission('subsidy:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.session.user!;
      const access = await SubsidyService.getAuthorizedDocumentAccess(
        req.params.id as string,
        req.params.docId as string,
        { userId: user.userId }
      );
      return sendSuccess(req, res, access);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/v1/subsidies/:id/portal-sync
 * Update PM Surya Ghar 10-step portal milestones, DISCOM hierarchy details, and 2-Tranche Loan details.
 */
subsidyRouter.patch(
  '/:id/portal-sync',
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { SubsidyApplication } = await import('../models/SubsidyApplication.js');
      const app = await SubsidyApplication.findById(req.params.id);
      if (!app) {
        return next(AppError.notFound('SubsidyApplication'));
      }

      const { discomDetails, portalMilestones, loanDetails, portalApplicationNumber } = req.body || {};
      if (portalApplicationNumber !== undefined) {
        app.portalApplicationNumber = String(portalApplicationNumber || '').trim();
      }
      if (discomDetails && typeof discomDetails === 'object') {
        app.discomDetails = { ...(app.discomDetails || {}), ...discomDetails };
      }
      if (Array.isArray(portalMilestones)) {
        app.portalMilestones = portalMilestones;
      }
      if (loanDetails && typeof loanDetails === 'object') {
        app.loanDetails = { ...(app.loanDetails || { loanTaken: false }), ...loanDetails };
      }

      await app.save();
      return sendSuccess(req, res, app);
    } catch (err) {
      return next(err);
    }
  }
);

const EXACT_32_CSV_HEADERS = [
  'Serial Number', 'Application Submitted Date', 'Current Status of Application',
  'Consumer Name', 'Mobile No. of Consumer', 'Email of Consumer', 'Consumer Address',
  'District Name', 'State Name', 'Consumer Number', 'Vendor Selection Date By Consumer',
  'Vendor Consent Date', 'Proposed PV Capacity (kWp)', 'Loan Taken (Yes/No)',
  'Loan Application Date', 'Loan Applied at Bank', 'Loan Status : Pending/ Sanctioned/Rejected',
  'Loan Sanctioned date', 'Loan Disbursed Date (First Tranche)', 'Loan Disbursed Amount (First Tranche)',
  'Loan First Tranche Disbursal UTR', 'Loan Disbursed Date (Second Tranche)',
  'Loan Disbursed Amount (Second Tranche)', 'Loan Second Tranche Disbursal UTR',
  'Solar Plant Installation Date', 'PV Module Make', 'Module Capacity (WP)',
  'Module Quantity', 'Inverter Capacity (kW)', 'Inverter Make', 'Inspection Date', 'Subsidy Redeem Date'
];

/**
 * POST /api/v1/subsidies/import-csv
 * Bulk import 32-column PM Surya Ghar CSV (supports dryRun preview).
 */
subsidyRouter.post(
  '/import-csv',
  requirePermission('subsidy:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { csvText, dryRun } = req.body || {};
      if (typeof csvText !== 'string' || !csvText.trim()) {
        return next(AppError.validation('csvText (non-empty string) is required.'));
      }
      const user = req.session.user!;
      const result = await SubsidyService.importPmSuryaGharCsv(
        csvText,
        { userId: user.userId },
        Boolean(dryRun)
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/subsidies/import-csv
 * Validate exact 32-column PM Surya Ghar CSV headers, detect duplicates, preserve UTR/mobile/consumer numbers as text,
 * and safely update existing SubsidyApplication records when confirmed.
 */
subsidyRouter.post(
  '/import-csv',
  requirePermission('subsidy:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { headers = [], rows = [], commit = false } = req.body || {};
      if (!Array.isArray(headers) || headers.length !== EXACT_32_CSV_HEADERS.length) {
        return next(AppError.validationFailed(`Expected exactly ${EXACT_32_CSV_HEADERS.length} CSV headers.`));
      }
      for (let i = 0; i < EXACT_32_CSV_HEADERS.length; i++) {
        if (String(headers[i] || '').trim() !== EXACT_32_CSV_HEADERS[i]) {
          return next(AppError.validationFailed(`Header mismatch at column ${i + 1}: expected '${EXACT_32_CSV_HEADERS[i]}', got '${headers[i]}'.`));
        }
      }

      const { SubsidyApplication } = await import('../models/SubsidyApplication.js');
      const results: Array<{ rowNumber: number; consumerNumber: string; status: 'VALID' | 'DUPLICATE' | 'ERROR'; message: string }> = [];
      let validCount = 0;
      let duplicateCount = 0;
      let errorCount = 0;
      const seenConsumers = new Set<string>();

      for (let idx = 0; idx < (Array.isArray(rows) ? rows : []).length; idx++) {
        const row = rows[idx] || {};
        const rowNumber = idx + 1;
        const consumerNumber = String(row['Consumer Number'] || '').replace(/^'/, '').trim();
        const consumerName = String(row['Consumer Name'] || '').trim();
        const cap = Number(row['Proposed PV Capacity (kWp)']);

        if (!consumerNumber || !consumerName || !Number.isFinite(cap) || cap <= 0) {
          errorCount++;
          results.push({ rowNumber, consumerNumber, status: 'ERROR', message: 'Missing or invalid Consumer Number, Consumer Name, or Proposed PV Capacity.' });
          continue;
        }
        if (seenConsumers.has(consumerNumber)) {
          duplicateCount++;
          results.push({ rowNumber, consumerNumber, status: 'DUPLICATE', message: 'Duplicate Consumer Number within CSV.' });
          continue;
        }
        seenConsumers.add(consumerNumber);

        const existing = await SubsidyApplication.findOne({ 'discomDetails.consumerNumber': consumerNumber });
        if (existing && !commit) {
          duplicateCount++;
          results.push({ rowNumber, consumerNumber, status: 'DUPLICATE', message: `Matches existing application ${existing.applicationNumber}.` });
          continue;
        }

        if (commit && existing) {
          const utr1 = String(row['Loan First Tranche Disbursal UTR'] || '').trim();
          const utr2 = String(row['Loan Second Tranche Disbursal UTR'] || '').trim();
          existing.loanDetails = {
            ...(existing.loanDetails || { loanTaken: false }),
            loanTaken: String(row['Loan Taken (Yes/No)'] || '').toLowerCase() === 'yes',
            loanAppliedBank: String(row['Loan Applied at Bank'] || '').trim() || existing.loanDetails?.loanAppliedBank,
            firstTrancheUtr: utr1 || existing.loanDetails?.firstTrancheUtr,
            secondTrancheUtr: utr2 || existing.loanDetails?.secondTrancheUtr
          };
          await existing.save();
        }

        validCount++;
        results.push({ rowNumber, consumerNumber, status: 'VALID', message: existing ? 'Linked & updated existing application.' : 'Validated.' });
      }

      return sendSuccess(req, res, { total: results.length, validCount, duplicateCount, errorCount, results });
    } catch (err) {
      return next(err);
    }
  }
);

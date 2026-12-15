/**
 * INS Solar Business Management Software — Quotation Routes
 *
 * Provides versioned REST endpoints mounted at /api/v1/quotations:
 * - POST /: create new quotation (R0)
 * - GET /: list quotations with filtering and pagination
 * - GET /:id: get quotation details and revision history
 * - POST /:id/revisions: create new revision (R1, R2...)
 * - POST /:id/approve-discount: approve discount (anti-self-approval enforced)
 * - POST /:id/reject-discount: reject discount
 * - POST /:id/send: mark quotation as issued/sent to customer
 * - GET /:id/pdf: view/download proposal document
 */

import { Router, Request, Response, NextFunction } from 'express';
import {
  CreateQuotationInputSchema,
  ReviseQuotationInputSchema,
  DiscountApprovalInputSchema,
  QuotationFilterSchema
} from '@ins-solar/shared';
import { QuotationService } from '../services/quotationService.js';
import { ProposalCompilerService } from '../services/proposalCompilerService.js';
import { Quotation } from '../models/Quotation.js';
import { SalesOrder } from '../models/SalesOrder.js';
import { requireAuth, requireEmployee, requirePermission } from '../middleware/authorize.js';
import { sendSuccess } from '../utils/responseEnvelope.js';
import { AppError } from '../errors/AppError.js';

export const quotationRouter = Router();

// Internal staff routes require authentication & employee boundary
quotationRouter.use(requireAuth);
quotationRouter.use(requireEmployee);

/**
 * POST /api/v1/quotations
 * Create initial quotation (R0).
 */
quotationRouter.post(
  '/',
  requirePermission('quote:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = CreateQuotationInputSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const quotation = await QuotationService.createQuotation(parseResult.data, user, context);
      return sendSuccess(req, res, quotation, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/quotations
 * List quotations with status, customer, and approval filters.
 */
quotationRouter.get(
  '/',
  requirePermission('quote:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = QuotationFilterSchema.safeParse(req.query);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user;
      const result = await QuotationService.listQuotations(parseResult.data, user as any);
      return sendSuccess(req, res, result.items, 200, result.pagination);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/quotations/deal-accounts
 * List quotations with their Original Quotation Amount, Negotiated Discount,
 * Additional Charges, Final Deal Amount, Deal Status, and linked Sales Order.
 */
quotationRouter.get(
  '/deal-accounts',
  requirePermission('quote:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const search = String(req.query.search || '').trim().toLowerCase();
      const dealStatus = String(req.query.dealStatus || '').trim();

      const quotations = await Quotation.find({ isArchived: { $ne: true } })
        .populate('customerId', 'name customerCode phone')
        .sort({ createdAt: -1 })
        .lean();

      const quotationIds = quotations.map((q: any) => q._id);
      const orders = await SalesOrder.find({ quotationId: { $in: quotationIds } })
        .select('orderNumber quotationId netTotalPaise originalQuotationPaise finalDealPaise status')
        .lean();

      const orderByQuoteId = new Map<string, any>();
      for (const ord of orders) {
        orderByQuoteId.set(String(ord.quotationId), ord);
      }

      let items = quotations.map((q: any) => {
        const originalPaise = q.dealNegotiation?.originalQuotationPaise ?? q.netTotalPaise ?? 0;
        const discountPaise = q.dealNegotiation?.negotiatedDiscountPaise ?? 0;
        const chargesPaise = q.dealNegotiation?.additionalChargesPaise ?? 0;
        const finalDealPaise = q.dealNegotiation?.finalDealPaise ?? Math.max(0, originalPaise - discountPaise + chargesPaise);
        const currentDealStatus = q.dealNegotiation?.dealStatus ?? 'NONE';
        const linkedOrder = orderByQuoteId.get(String(q._id)) || null;

        return {
          _id: q._id,
          quotationNumber: q.quotationNumber,
          revisionNumber: q.revisionNumber,
          status: q.status,
          createdAt: q.createdAt,
          customer: q.customerId,
          originalQuotationPaise: originalPaise,
          negotiatedDiscountPaise: discountPaise,
          additionalChargesPaise: chargesPaise,
          finalDealPaise,
          differencePaise: originalPaise - finalDealPaise,
          negotiationReason: q.dealNegotiation?.negotiationReason || '',
          dealStatus: currentDealStatus,
          approvedAt: q.dealNegotiation?.approvedAt || null,
          salesOrder: linkedOrder
            ? {
                _id: linkedOrder._id,
                orderNumber: linkedOrder.orderNumber,
                status: linkedOrder.status,
                netTotalPaise: linkedOrder.netTotalPaise
              }
            : null
        };
      });

      if (dealStatus && dealStatus !== 'ALL') {
        items = items.filter((item) => item.dealStatus === dealStatus);
      }
      if (search) {
        items = items.filter((item) => {
          const qNum = String(item.quotationNumber || '').toLowerCase();
          const cName = String(item.customer?.name || '').toLowerCase();
          const cCode = String(item.customer?.customerCode || '').toLowerCase();
          const oNum = String(item.salesOrder?.orderNumber || '').toLowerCase();
          return qNum.includes(search) || cName.includes(search) || cCode.includes(search) || oNum.includes(search);
        });
      }

      return sendSuccess(req, res, items, 200);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/quotations/:id
 * Retrieve quotation details with populates.
 */
quotationRouter.get(
  '/:id',
  requirePermission('quote:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const quotation = await QuotationService.getQuotationById(id);
      return sendSuccess(req, res, quotation, 200);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/quotations/:id/revisions
 * Create a new revision (R1, R2...) without modifying historical issued revision.
 */
quotationRouter.post(
  '/:id/revisions',
  requirePermission('quote:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const parseResult = ReviseQuotationInputSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const revised = await QuotationService.reviseQuotation(id, parseResult.data, user, context);
      return sendSuccess(req, res, revised, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/quotations/:id/approve-discount
 * Authorized manager approves discount (anti-self-approval enforced).
 */
quotationRouter.post(
  '/:id/approve-discount',
  requirePermission('quote:discount_approve'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const parseResult = DiscountApprovalInputSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const result = await QuotationService.approveDiscount(id, parseResult.data, user, context);
      return sendSuccess(req, res, result, 200);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/quotations/:id/reject-discount
 * Authorized manager rejects discount.
 */
quotationRouter.post(
  '/:id/reject-discount',
  requirePermission('quote:discount_approve'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const parseResult = DiscountApprovalInputSchema.safeParse({
        ...req.body,
        action: 'REJECT'
      });
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const result = await QuotationService.approveDiscount(id, parseResult.data, user, context);
      return sendSuccess(req, res, result, 200);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/quotations/:id/send
 * Mark quotation as issued/sent to customer.
 */
quotationRouter.post(
  '/:id/send',
  requirePermission('quote:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const quotation = await QuotationService.markAsSent(id, user, context);
      return sendSuccess(req, res, quotation, 200);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/quotations/:id/customer-decision
 * Record customer acceptance or rejection from employee workstation.
 */
quotationRouter.post(
  '/:id/customer-decision',
  requirePermission('quote:update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const { decision, notes, rejectionReason } = req.body;
      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const result = await QuotationService.recordWorkstationCustomerDecision(
        id,
        {
          action: decision === 'ACCEPT' ? 'ACCEPT' : 'REJECT',
          notes,
          rejectionReason
        },
        user,
        context
      );

      return sendSuccess(req, res, result, 200);
    } catch (err) {
      return next(err);
    }
  }
);

quotationRouter.get(
  '/:id/pdf',
  requirePermission('quote:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id === 'undefined' || id === 'null' || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const html = await ProposalCompilerService.compileProposalHtml(id);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(html);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/quotations/:id/deal-negotiation
 * Save or approve a separate Final Deal Amount without overwriting Original Quotation Amount.
 */
quotationRouter.post(
  '/:id/deal-negotiation',
  requirePermission('quote:create'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
        return next(AppError.validationFailed('Invalid Quotation ID format.'));
      }

      const quotation = await Quotation.findById(id);
      if (!quotation) {
        return next(AppError.notFound('Quotation'));
      }

      const linkedOrder = await SalesOrder.findOne({
        quotationId: quotation._id,
        status: { $ne: 'CANCELLED' }
      }).select('orderNumber');
      if (linkedOrder) {
        return next(
          AppError.businessRule(
            `Deal amount is locked because Sales Order ${linkedOrder.orderNumber} already uses this quotation. Change the order instead of rewriting the approved deal.`
          )
        );
      }

      const {
        negotiatedDiscountPaise = 0,
        additionalChargesPaise = 0,
        negotiationReason = '',
        approve = false
      } = req.body || {};

      const user = req.session.user;
      if (approve) {
        const perms: string[] = Array.isArray((user as any)?.permissions) ? (user as any).permissions : [];
        const role = String((user as any)?.role || '').toUpperCase();
        if (role !== 'ADMIN' && role !== 'SUPERADMIN' && !perms.includes('quote:approve_discount')) {
          return next(AppError.forbidden('You do not have permission to approve final deal amounts.'));
        }
      }

      const discount = Math.max(0, Math.round(Number(negotiatedDiscountPaise) || 0));
      const charges = Math.max(0, Math.round(Number(additionalChargesPaise) || 0));
      const originalPaise = quotation.netTotalPaise;
      const finalDealPaise = Math.max(0, originalPaise - discount + charges);

      quotation.dealNegotiation = {
        originalQuotationPaise: originalPaise,
        negotiatedDiscountPaise: discount,
        additionalChargesPaise: charges,
        finalDealPaise,
        negotiationReason: String(negotiationReason || '').trim(),
        dealStatus: approve ? 'APPROVED' : 'DRAFT',
        approvedBy: approve && user?.userId ? (user.userId as any) : quotation.dealNegotiation?.approvedBy,
        approvedAt: approve ? new Date() : quotation.dealNegotiation?.approvedAt
      };

      await quotation.save();
      return sendSuccess(req, res, quotation, 200);
    } catch (err) {
      return next(err);
    }
  }
);

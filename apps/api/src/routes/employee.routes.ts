import { Router, Request, Response, NextFunction } from 'express';
import {
  createEmployeeProfileSchema,
  updateEmployeeProfileSchema,
  employeeFilterSchema,
  UserRole,
  Department
} from '@ins-solar/shared';
import argon2 from 'argon2';
import { EmployeeService } from '../services/employeeService.js';
import { EmployeeProfile } from '../models/EmployeeProfile.js';
import { User } from '../models/User.js';
import { requireAuth, requireEmployee, requirePermission } from '../middleware/authorize.js';
import { sendSuccess } from '../utils/responseEnvelope.js';
import { AppError } from '../errors/AppError.js';

export const employeeRouter = Router();

employeeRouter.use(requireAuth);
employeeRouter.use(requireEmployee);

/**
 * GET /api/v1/employees
 * List employee profiles with department, status, availability filters and workload.
 */
employeeRouter.get(
  '/',
  requirePermission('employee:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = employeeFilterSchema.safeParse(req.query);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const result = await EmployeeService.listEmployees(parseResult.data);
      return sendSuccess(req, res, result);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/employees/available-users
 * List active users who do not yet have a linked EmployeeProfile.
 */
employeeRouter.get(
  '/available-users',
  requirePermission('employee:manage'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const linkedProfiles = await EmployeeProfile.find({}, { userId: 1 }).lean();
      const linkedUserIds = linkedProfiles.map(p => p.userId).filter(Boolean);

      const users = await User.find(
        { _id: { $nin: linkedUserIds } },
        { firstName: 1, lastName: 1, email: 1, phone: 1, role: 1, department: 1, isActive: 1 }
      )
        .sort({ firstName: 1, lastName: 1 })
        .lean();

      return sendSuccess(req, res, { items: users });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/employees/create-user
 * Admin-only: create a new staff login user account so it can be linked to an EmployeeProfile.
 */
employeeRouter.post(
  '/create-user',
  requirePermission('employee:manage'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { firstName, lastName, email, phone, password, role, department } = req.body || {};
      if (!firstName?.trim() || !email?.trim() || !password || String(password).length < 6) {
        return next(
          AppError.validation('First name, valid email, and password (min 6 chars) are required.')
        );
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return next(AppError.conflict(`A user with email '${normalizedEmail}' already exists.`));
      }

      const passwordHash = await argon2.hash(String(password));
      const newUser = await User.create({
        firstName: String(firstName).trim(),
        lastName: String(lastName || '').trim() || 'Staff',
        email: normalizedEmail,
        phone: String(phone || '').trim() || undefined,
        passwordHash,
        role: Object.values(UserRole).includes(role) ? role : UserRole.SALES_EXECUTIVE,
        department: Object.values(Department).includes(department)
          ? department
          : Department.OPERATIONS,
        isActive: true
      });

      return sendSuccess(
        req,
        res,
        {
          _id: newUser._id,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          email: newUser.email,
          phone: newUser.phone,
          role: newUser.role,
          department: newUser.department
        },
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/employees/:id
 * Get single employee profile with detailed workload summary.
 */
employeeRouter.get(
  '/:id',
  requirePermission('employee:read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await EmployeeService.getEmployeeById(req.params.id as string);
      return sendSuccess(req, res, result);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/employees
 * Create HR operational profile linked to an existing User.
 */
employeeRouter.post(
  '/',
  requirePermission('employee:manage'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = createEmployeeProfileSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const profile = await EmployeeService.createProfile(parseResult.data, {
        userId: user.userId,
        ...context
      });
      return sendSuccess(req, res, profile, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PUT /api/v1/employees/:id
 * Update employee operational metadata.
 */
employeeRouter.put(
  '/:id',
  requirePermission('employee:manage'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = updateEmployeeProfileSchema.safeParse(req.body);
      if (!parseResult.success) {
        return next(AppError.validation(parseResult.error));
      }

      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const updated = await EmployeeService.updateProfile(
        req.params.id as string,
        parseResult.data,
        {
          userId: user.userId,
          ...context
        }
      );
      return sendSuccess(req, res, updated);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/v1/employees/:id/deactivate
 * Safely deactivate employee without deleting history, optionally reassigning pending tasks/visits.
 */
employeeRouter.patch(
  '/:id/deactivate',
  requirePermission('employee:manage'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reassignToUserId, deactivationReason } = req.body || {};
      const user = req.session.user!;
      const context = {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: (req as any).correlationId
      };

      const result = await EmployeeService.deactivateEmployee(
        req.params.id as string,
        { reassignToUserId, reassignmentReason: deactivationReason },
        {
          userId: user.userId,
          ...context
        }
      );
      return sendSuccess(req, res, result);
    } catch (err) {
      return next(err);
    }
  }
);

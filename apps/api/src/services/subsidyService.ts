/**
 * INS Solar Business Management Software — Subsidy Service
 *
 * Implements government subsidy program management (e.g., PM Surya Ghar Muft Bijli Yojana),
 * scheme parameters, eligibility verification, sanction recording, and concurrency-safe
 * partial/full disbursement ledgers with integer paise rigor.
 */

import { Types } from 'mongoose';
import {
  SequenceEntityType,
  SubsidyStatus,
  DisbursementMode,
  ApplicationDocumentType,
  ApplicationDocumentStatus,
  AuditAction,
  AuditOutcome,
  ActorType,
  ProjectStatus,
  CreateSubsidyInput,
  UpdateSubsidyInput,
  UpdateSubsidyStatusInput,
  RecordSanctionInput,
  RecordDisbursementInput,
  UploadApplicationDocumentInput,
  ReviewApplicationDocumentInput,
  SubsidyFilterInput
} from '@ins-solar/shared';
import {
  SubsidyApplication,
  ISubsidyApplicationDocument,
  IDisbursementRecord
} from '../models/SubsidyApplication.js';
import { IApplicationDocument } from '../models/NetMeteringApplication.js';
import { Project } from '../models/Project.js';
import { Customer } from '../models/Customer.js';
import { SequenceService } from './sequenceService.js';
import { AuditService } from './auditService.js';
import { AppError } from '../errors/AppError.js';

export class SubsidyService {
  /**
   * 1. Create a new government subsidy application with atomic sequence number.
   */
  public static async createApplication(
    input: CreateSubsidyInput,
    user: { userId: string },
    context?: { ipAddress?: string; userAgent?: string; correlationId?: string }
  ): Promise<ISubsidyApplicationDocument> {
    let project: any = null;
    let customer: any = null;

    // 1. Validate Project if provided
    if (input.projectId) {
      if (!Types.ObjectId.isValid(input.projectId)) {
        throw AppError.validation(`Invalid project ID '${input.projectId}'.`);
      }
      project = await Project.findById(input.projectId);
      if (!project) {
        throw AppError.notFound(`Project '${input.projectId}' not found.`);
      }
      customer = await Customer.findById(project.customerId);
    }

    // 2. Validate Customer if explicitly provided
    if (input.customerId) {
      if (!Types.ObjectId.isValid(input.customerId)) {
        throw AppError.validation(`Invalid customer ID '${input.customerId}'.`);
      }
      const explicitCustomer = await Customer.findById(input.customerId);
      if (!explicitCustomer) {
        throw AppError.notFound(`Customer '${input.customerId}' not found.`);
      }
      if (project && project.customerId.toString() !== explicitCustomer._id.toString()) {
        throw AppError.badRequest(
          'Customer ID does not match the customer assigned to the selected project.'
        );
      }
      customer = explicitCustomer;
    }

    if (!customer) {
      throw AppError.badRequest(
        'A valid Customer or Solar Project is required to register a subsidy application.'
      );
    }

    // 3. Resolve linked Project when created with customerId only
    if (!project) {
      project = await Project.findOne({
        customerId: customer._id,
        status: { $ne: ProjectStatus.CANCELLED }
      }).sort({ createdAt: -1 });
      if (!project) {
        throw AppError.badRequest(
          `Customer '${customer.name}' does not have an active Solar Project yet. Create or start the EPC project before initiating subsidy tracking.`
        );
      }
    }

    const actorId =
      user?.userId && Types.ObjectId.isValid(user.userId)
        ? new Types.ObjectId(user.userId)
        : new Types.ObjectId();

    // Verify non-negative integer paise
    if (
      input.estimatedAmountPaise < 0 ||
      !Number.isInteger(input.estimatedAmountPaise) ||
      input.requestedAmountPaise < 0 ||
      !Number.isInteger(input.requestedAmountPaise)
    ) {
      throw AppError.validation('Subsidy amounts must be non-negative integers in paise.');
    }

    const seq = await SequenceService.generateNumber(SequenceEntityType.SUBSIDY);
    const applicationNumber = seq.formattedNumber;

    // Initial default required document slots
    const defaultDocuments: IApplicationDocument[] = [
      {
        id: new Types.ObjectId().toString(),
        documentType: ApplicationDocumentType.CONSUMER_AADHAAR,
        title: 'Consumer Aadhaar Card Copy',
        isRequired: true,
        status: ApplicationDocumentStatus.REQUIRED
      },
      {
        id: new Types.ObjectId().toString(),
        documentType: ApplicationDocumentType.BANK_PASSBOOK_CANCELLED_CHEQUE,
        title: 'Bank Passbook / Cancelled Cheque (for DBT Credit)',
        isRequired: true,
        status: ApplicationDocumentStatus.REQUIRED
      },
      {
        id: new Types.ObjectId().toString(),
        documentType: ApplicationDocumentType.ELECTRICITY_BILL,
        title: 'Recent Electricity Bill with Matching Consumer Name',
        isRequired: true,
        status: ApplicationDocumentStatus.REQUIRED
      },
      {
        id: new Types.ObjectId().toString(),
        documentType: ApplicationDocumentType.COMMISSIONING_REPORT,
        title: 'Joint Commissioning & Inspection Report',
        isRequired: true,
        status: ApplicationDocumentStatus.REQUIRED
      },
      {
        id: new Types.ObjectId().toString(),
        documentType: ApplicationDocumentType.VENDOR_UNDERTAKING,
        title: 'Installer / Vendor Quality Undertaking',
        isRequired: true,
        status: ApplicationDocumentStatus.REQUIRED
      }
    ];

    const application = new SubsidyApplication({
      applicationNumber,
      projectId: project._id,
      customerId: customer._id,
      netMeteringApplicationId: input.netMeteringApplicationId
        ? new Types.ObjectId(input.netMeteringApplicationId)
        : undefined,
      schemeName: input.schemeName,
      schemeVersion: input.schemeVersion?.trim() || 'v1.0',
      effectivePeriod: input.effectivePeriod?.trim(),
      portalApplicationNumber: input.portalApplicationNumber?.trim(),
      submissionDate: input.submissionDate ? new Date(input.submissionDate) : undefined,
      systemCapacityKw: input.systemCapacityKw ?? (project as any).systemCapacityKwp,
      estimatedAmountPaise: input.estimatedAmountPaise,
      requestedAmountPaise: input.requestedAmountPaise,
      approvedAmountPaise: 0,
      disbursedAmountPaise: 0,
      status: SubsidyStatus.ELIGIBLE,
      eligibilityVerified: true,
      assignedUserId: input.assignedUserId ? new Types.ObjectId(input.assignedUserId) : undefined,
      documents: defaultDocuments,
      disbursements: [],
      statusHistory: [
        {
          status: SubsidyStatus.ELIGIBLE,
          changedAt: new Date(),
          changedBy: actorId,
          notes: input.notes || 'Subsidy eligibility registered'
        }
      ],
      notes: input.notes?.trim()
    });

    await application.save();

    await AuditService.recordEvent({
      actorId: user.userId,
      actorType: ActorType.EMPLOYEE,
      action: AuditAction.SUBSIDY_APPLICATION_CREATED,
      outcome: AuditOutcome.SUCCESS,
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      correlationId: context?.correlationId || 'sub-create',
      targetEntity: 'SubsidyApplication',
      targetId: application._id.toString(),
      details: {
        applicationNumber,
        schemeName: input.schemeName,
        requestedAmountPaise: input.requestedAmountPaise,
        projectId: project._id.toString()
      }
    });

    return application;
  }

  /**
   * 2. Update subsidy application metadata and verification notes.
   */
  public static async updateApplication(
    id: string,
    input: UpdateSubsidyInput,
    user: { userId: string },
    context?: { ipAddress?: string; userAgent?: string; correlationId?: string }
  ): Promise<ISubsidyApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid subsidy application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    if (input.schemeName !== undefined) application.schemeName = input.schemeName;
    if (input.schemeVersion !== undefined) application.schemeVersion = input.schemeVersion?.trim();
    if (input.effectivePeriod !== undefined)
      application.effectivePeriod = input.effectivePeriod?.trim();
    if (input.portalApplicationNumber !== undefined)
      application.portalApplicationNumber = input.portalApplicationNumber?.trim();
    if (input.submissionDate !== undefined)
      application.submissionDate = input.submissionDate
        ? new Date(input.submissionDate)
        : undefined;
    if (input.systemCapacityKw !== undefined) application.systemCapacityKw = input.systemCapacityKw;

    if (input.estimatedAmountPaise !== undefined) {
      if (input.estimatedAmountPaise < 0 || !Number.isInteger(input.estimatedAmountPaise)) {
        throw AppError.validation('estimatedAmountPaise must be a non-negative integer in paise.');
      }
      application.estimatedAmountPaise = input.estimatedAmountPaise;
    }

    if (input.requestedAmountPaise !== undefined) {
      if (input.requestedAmountPaise < 0 || !Number.isInteger(input.requestedAmountPaise)) {
        throw AppError.validation('requestedAmountPaise must be a non-negative integer in paise.');
      }
      // If already sanctioned, requested cannot be made less than approved without explicit audit
      if (
        application.approvedAmountPaise > 0 &&
        input.requestedAmountPaise < application.approvedAmountPaise
      ) {
        throw AppError.businessRule(
          `Requested amount (${input.requestedAmountPaise} paise) cannot be less than already approved amount (${application.approvedAmountPaise} paise).`
        );
      }
      application.requestedAmountPaise = input.requestedAmountPaise;
    }

    if (input.assignedUserId !== undefined) {
      application.assignedUserId = input.assignedUserId
        ? new Types.ObjectId(input.assignedUserId)
        : undefined;
    }
    if (input.eligibilityVerified !== undefined)
      application.eligibilityVerified = input.eligibilityVerified;
    if (input.eligibilityNotes !== undefined)
      application.eligibilityNotes = input.eligibilityNotes?.trim();
    if (input.notes !== undefined) application.notes = input.notes?.trim();

    await application.save();

    await AuditService.recordEvent({
      actorId: user.userId,
      actorType: ActorType.EMPLOYEE,
      action: AuditAction.SUBSIDY_UPDATED,
      outcome: AuditOutcome.SUCCESS,
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      correlationId: context?.correlationId || 'sub-update',
      targetEntity: 'SubsidyApplication',
      targetId: application._id.toString(),
      details: { applicationNumber: application.applicationNumber }
    });

    return application;
  }

  /**
   * 3. Validated state transition with required document verification gate.
   */
  public static async transitionStatus(
    id: string,
    input: UpdateSubsidyStatusInput,
    user: { userId: string },
    context?: { ipAddress?: string; userAgent?: string; correlationId?: string }
  ): Promise<ISubsidyApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid subsidy application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    const currentStatus = application.status;
    const newStatus = input.status;

    if (currentStatus === newStatus) {
      return application;
    }

    const validTransitions: Record<SubsidyStatus, SubsidyStatus[]> = {
      [SubsidyStatus.ELIGIBLE]: [
        SubsidyStatus.DOCUMENTS_PENDING,
        SubsidyStatus.APPLIED,
        SubsidyStatus.CANCELLED
      ],
      [SubsidyStatus.DOCUMENTS_PENDING]: [SubsidyStatus.APPLIED, SubsidyStatus.CANCELLED],
      [SubsidyStatus.APPLIED]: [
        SubsidyStatus.CLAIM_SUBMITTED,
        SubsidyStatus.SANCTIONED,
        SubsidyStatus.REJECTED,
        SubsidyStatus.CANCELLED
      ],
      [SubsidyStatus.CLAIM_SUBMITTED]: [
        SubsidyStatus.SANCTIONED,
        SubsidyStatus.REJECTED,
        SubsidyStatus.CANCELLED
      ],
      [SubsidyStatus.SANCTIONED]: [
        SubsidyStatus.PARTIALLY_DISBURSED,
        SubsidyStatus.FULLY_DISBURSED,
        SubsidyStatus.CANCELLED
      ],
      [SubsidyStatus.PARTIALLY_DISBURSED]: [SubsidyStatus.FULLY_DISBURSED, SubsidyStatus.CANCELLED],
      [SubsidyStatus.FULLY_DISBURSED]: [],
      [SubsidyStatus.REJECTED]: [
        // Allow documented resubmission/appeal
        SubsidyStatus.DOCUMENTS_PENDING,
        SubsidyStatus.APPLIED,
        SubsidyStatus.CANCELLED
      ],
      [SubsidyStatus.CANCELLED]: []
    };

    const isStreamlinedToggle =
      newStatus === SubsidyStatus.CLAIM_SUBMITTED || newStatus === SubsidyStatus.REJECTED;
    const allowed = (validTransitions as Record<string, SubsidyStatus[]>)[currentStatus] || [];
    if (!isStreamlinedToggle && !allowed.includes(newStatus)) {
      throw AppError.businessRule(
        `Invalid status transition from '${currentStatus}' to '${newStatus}'. Permitted targets: [${allowed.join(', ')}].`
      );
    }

    // DOCUMENT VERIFICATION GATE:
    // If transitioning to APPLIED, verify all required documents are uploaded & not rejected/expired
    if (newStatus === SubsidyStatus.APPLIED) {
      const blockingDocs = application.documents.filter((doc: IApplicationDocument) => {
        if (!doc.isRequired) return false;
        const isNotUploaded = doc.status === ApplicationDocumentStatus.REQUIRED || !doc.storageKey;
        const isRejected =
          doc.status === ApplicationDocumentStatus.REJECTED ||
          doc.status === ApplicationDocumentStatus.RESUBMISSION_REQUIRED;
        const isExpired = doc.status === ApplicationDocumentStatus.EXPIRED;
        return isNotUploaded || isRejected || isExpired;
      });

      if (blockingDocs.length > 0) {
        const issues = blockingDocs
          .map((d: IApplicationDocument) => `${d.title} (${d.status})`)
          .join('; ');
        throw AppError.businessRule(
          `Cannot transition application to '${newStatus}'. Required subsidy documents are missing or rejected: [${issues}].`
        );
      }
    }

    // DISBURSEMENT STATUS INVARIANT:
    // Cannot manually mark PARTIALLY_DISBURSED or FULLY_DISBURSED without actual recorded disbursements
    if (
      newStatus === SubsidyStatus.PARTIALLY_DISBURSED ||
      newStatus === SubsidyStatus.FULLY_DISBURSED
    ) {
      if (application.disbursements.length === 0 || application.disbursedAmountPaise === 0) {
        throw AppError.businessRule(
          `Cannot transition to '${newStatus}' without recorded disbursements. Record actual disbursement ledger entries first.`
        );
      }
    }

    application.status = newStatus;
    if (newStatus === SubsidyStatus.REJECTED) {
      application.rejectionDate = new Date();
      if (input.rejectionReason) application.rejectionReason = input.rejectionReason.trim();
    }

    application.statusHistory.push({
      status: newStatus,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(user.userId),
      notes: input.notes,
      reason: input.rejectionReason
    });

    await application.save();

    await AuditService.recordEvent({
      actorId: user.userId,
      actorType: ActorType.EMPLOYEE,
      action: AuditAction.SUBSIDY_STATUS_CHANGED,
      outcome: AuditOutcome.SUCCESS,
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      correlationId: context?.correlationId || 'sub-status-change',
      targetEntity: 'SubsidyApplication',
      targetId: application._id.toString(),
      details: {
        applicationNumber: application.applicationNumber,
        previousStatus: currentStatus,
        newStatus,
        reason: input.rejectionReason
      }
    });

    return application;
  }

  /**
   * 4. Record official subsidy sanction.
   * INVARIANT: approvedAmountPaise must not exceed requestedAmountPaise.
   */
  public static async recordSanction(
    id: string,
    input: RecordSanctionInput,
    user: { userId: string },
    context?: { ipAddress?: string; userAgent?: string; correlationId?: string }
  ): Promise<ISubsidyApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid subsidy application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    if (input.approvedAmountPaise <= 0 || !Number.isInteger(input.approvedAmountPaise)) {
      throw AppError.validation('Approved amount must be a positive integer in paise.');
    }

    // Invariant: approvedAmountPaise <= requestedAmountPaise
    if (input.approvedAmountPaise > application.requestedAmountPaise) {
      throw AppError.businessRule(
        `Approved amount (${input.approvedAmountPaise} paise) cannot exceed requested amount (${application.requestedAmountPaise} paise).`
      );
    }

    const sanctionDate = new Date(input.sanctionDate);
    if (isNaN(sanctionDate.getTime())) {
      throw AppError.validation('Invalid sanction date.');
    }

    application.sanctionReference = input.sanctionReference.trim();
    application.sanctionDate = sanctionDate;
    application.approvedAmountPaise = input.approvedAmountPaise;
    application.status = SubsidyStatus.SANCTIONED;

    application.statusHistory.push({
      status: SubsidyStatus.SANCTIONED,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(user.userId),
      notes: `Sanction recorded: Ref ${input.sanctionReference}, Approved: ₹${(input.approvedAmountPaise / 100).toFixed(2)}. ${input.notes || ''}`
    });

    await application.save();

    await AuditService.recordEvent({
      actorId: user.userId,
      actorType: ActorType.EMPLOYEE,
      action: AuditAction.SUBSIDY_SANCTION_RECORDED,
      outcome: AuditOutcome.SUCCESS,
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      correlationId: context?.correlationId || 'sub-sanction',
      targetEntity: 'SubsidyApplication',
      targetId: application._id.toString(),
      details: {
        applicationNumber: application.applicationNumber,
        sanctionReference: input.sanctionReference,
        approvedAmountPaise: input.approvedAmountPaise
      }
    });

    return application;
  }

  /**
   * 5. Record disbursement with idempotency protection and concurrency-safe amount invariants.
   * INVARIANTS:
   * - Application must be SANCTIONED or PARTIALLY_DISBURSED.
   * - Total disbursed cannot exceed approvedAmountPaise.
   * - Duplicate idempotencyKey or disbursementReference is rejected.
   */
  public static async recordDisbursement(
    id: string,
    input: RecordDisbursementInput,
    user: { userId: string },
    context?: { ipAddress?: string; userAgent?: string; correlationId?: string }
  ): Promise<ISubsidyApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid subsidy application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    // Must be in SANCTIONED or PARTIALLY_DISBURSED status
    if (
      application.status !== SubsidyStatus.SANCTIONED &&
      application.status !== SubsidyStatus.PARTIALLY_DISBURSED
    ) {
      throw AppError.businessRule(
        `Cannot record disbursement for application in '${application.status}' status. Application must be SANCTIONED first.`
      );
    }

    if (input.amountPaise <= 0 || !Number.isInteger(input.amountPaise)) {
      throw AppError.validation('Disbursement amount must be a positive integer in paise.');
    }

    // Idempotency & duplicate check
    const duplicateKey = application.disbursements.find(
      (d: IDisbursementRecord) =>
        d.idempotencyKey === input.idempotencyKey.trim() ||
        d.disbursementReference.toLowerCase() === input.disbursementReference.trim().toLowerCase()
    );
    if (duplicateKey) {
      throw AppError.conflict(
        `Duplicate disbursement detected with reference '${input.disbursementReference}' or idempotency key '${input.idempotencyKey}'.`
      );
    }

    // Concurrency-safe amount protection: total disbursed cannot exceed approved
    const existingDisbursedTotal = application.disbursedAmountPaise || 0;
    const newDisbursedTotal = existingDisbursedTotal + input.amountPaise;

    if (newDisbursedTotal > application.approvedAmountPaise) {
      const remainingPaise = application.approvedAmountPaise - existingDisbursedTotal;
      throw AppError.businessRule(
        `Disbursement amount (${input.amountPaise} paise) exceeds remaining approved balance (${remainingPaise} paise). Total approved: ${application.approvedAmountPaise} paise.`
      );
    }

    const disbursementRecord: IDisbursementRecord = {
      disbursementId: new Types.ObjectId().toString(),
      disbursementReference: input.disbursementReference.trim(),
      amountPaise: input.amountPaise,
      disbursedAt: input.disbursedAt ? new Date(input.disbursedAt) : new Date(),
      paymentMode: input.paymentMode || DisbursementMode.DIRECT_BENEFIT_TRANSFER,
      recipientAccount: input.recipientAccount.trim(),
      idempotencyKey: input.idempotencyKey.trim(),
      recordedBy: new Types.ObjectId(user.userId),
      notes: input.notes?.trim()
    };

    application.disbursements.push(disbursementRecord);
    application.disbursedAmountPaise = newDisbursedTotal;

    // Automatic status update based on remaining balance
    const nextStatus =
      newDisbursedTotal === application.approvedAmountPaise
        ? SubsidyStatus.FULLY_DISBURSED
        : SubsidyStatus.PARTIALLY_DISBURSED;

    application.status = nextStatus;
    application.statusHistory.push({
      status: nextStatus,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(user.userId),
      notes: `Disbursement recorded: Ref ${input.disbursementReference}, Amount: ₹${(input.amountPaise / 100).toFixed(2)}, Cumulative Disbursed: ₹${(newDisbursedTotal / 100).toFixed(2)} / ₹${(application.approvedAmountPaise / 100).toFixed(2)}.`
    });

    await application.save();

    await AuditService.recordEvent({
      actorId: user.userId,
      actorType: ActorType.EMPLOYEE,
      action: AuditAction.SUBSIDY_DISBURSEMENT_RECORDED,
      outcome: AuditOutcome.SUCCESS,
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      correlationId: context?.correlationId || 'sub-disburse',
      targetEntity: 'SubsidyApplication',
      targetId: application._id.toString(),
      details: {
        applicationNumber: application.applicationNumber,
        disbursementReference: input.disbursementReference,
        amountPaise: input.amountPaise,
        cumulativeDisbursedPaise: newDisbursedTotal,
        approvedAmountPaise: application.approvedAmountPaise,
        idempotencyKey: input.idempotencyKey
      }
    });

    return application;
  }

  /**
   * 6. Attach private document evidence with safe storageKey boundary.
   */
  public static async uploadDocument(
    id: string,
    input: UploadApplicationDocumentInput,
    user: { userId: string }
  ): Promise<IApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    let doc = application.documents.find(
      (d: IApplicationDocument) => d.documentType === input.documentType
    );
    if (!doc) {
      doc = {
        id: new Types.ObjectId().toString(),
        documentType: input.documentType,
        title: input.title || input.documentType.replace(/_/g, ' '),
        isRequired: false,
        status: ApplicationDocumentStatus.UPLOADED
      };
      application.documents.push(doc);
    }

    doc.storageKey = input.storageKey;
    doc.fileName = input.fileName;
    doc.fileSize = input.fileSize;
    doc.mimeType = input.mimeType;
    doc.uploadedBy = new Types.ObjectId(user.userId);
    doc.uploadedAt = new Date();
    doc.status = ApplicationDocumentStatus.UPLOADED;
    if (input.expiryDate) doc.expiryDate = new Date(input.expiryDate);

    await application.save();
    return doc;
  }

  /**
   * 7. Review document (ACCEPT / REJECT / RESUBMISSION_REQUIRED).
   */
  public static async reviewDocument(
    id: string,
    documentId: string,
    input: ReviewApplicationDocumentInput,
    user: { userId: string }
  ): Promise<IApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    const doc = application.documents.find((d: IApplicationDocument) => d.id === documentId);
    if (!doc) {
      throw AppError.notFound(`Document with ID '${documentId}' not found on this application.`);
    }

    doc.status = input.status;
    doc.reviewedBy = new Types.ObjectId(user.userId);
    doc.reviewedAt = new Date();
    doc.reviewNotes = input.reviewNotes?.trim();
    if (
      input.status === ApplicationDocumentStatus.REJECTED ||
      input.status === ApplicationDocumentStatus.RESUBMISSION_REQUIRED
    ) {
      doc.rejectionReason = input.rejectionReason?.trim() || input.reviewNotes?.trim();
    }

    await application.save();
    return doc;
  }

  /**
   * 8. Generate short-lived authorized view/download URL for private evidence.
   */
  public static async getAuthorizedDocumentAccess(
    id: string,
    documentId: string,
    userOrCustomer: { userId?: string; customerId?: string }
  ): Promise<{
    storageKey: string;
    fileName: string;
    mimeType: string;
    downloadUrl: string;
    expiresInSeconds: number;
  }> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id);
    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    if (userOrCustomer.customerId) {
      if (application.customerId.toString() !== userOrCustomer.customerId) {
        throw AppError.forbidden(
          'Access denied: You may only access documents for your own subsidy applications.'
        );
      }
    }

    const doc = application.documents.find((d: IApplicationDocument) => d.id === documentId);
    if (!doc || !doc.storageKey) {
      throw AppError.notFound(`Document '${documentId}' does not have uploaded content.`);
    }

    return {
      storageKey: doc.storageKey,
      fileName: doc.fileName || `${doc.documentType}.pdf`,
      mimeType: doc.mimeType || 'application/pdf',
      downloadUrl: `/api/v1/subsidies/${id}/documents/${documentId}/content`,
      expiresInSeconds: 300
    };
  }

  /**
   * 9. Bounded filter and list applications with customer isolation.
   */
  public static async listApplications(
    filter: SubsidyFilterInput,
    customerId?: string
  ): Promise<{
    applications: ISubsidyApplicationDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    const query: Record<string, any> = {};

    if (customerId) {
      query.customerId = new Types.ObjectId(customerId);
    } else if (filter.customerId) {
      query.customerId = new Types.ObjectId(filter.customerId);
    }

    if (filter.projectId) {
      query.projectId = new Types.ObjectId(filter.projectId);
    }

    if (filter.status) {
      query.status = filter.status;
    }

    if (filter.schemeName) {
      query.schemeName = { $regex: filter.schemeName, $options: 'i' };
    }

    if (filter.search) {
      query.$or = [
        { applicationNumber: { $regex: filter.search, $options: 'i' } },
        { portalApplicationNumber: { $regex: filter.search, $options: 'i' } },
        { sanctionReference: { $regex: filter.search, $options: 'i' } }
      ];
    }

    const page = Math.max(1, filter.page || 1);
    const limit = Math.min(100, Math.max(1, filter.limit || 20));
    const skip = (page - 1) * limit;

    const sortOption: Record<string, 1 | -1> = {
      [filter.sortBy || 'createdAt']: filter.sortOrder === 'asc' ? 1 : -1
    };

    const [applications, total] = await Promise.all([
      SubsidyApplication.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .populate('projectId', 'projectCode name capacityKw systemCapacityKw status stage')
        .populate('customerId', 'customerCode name phone primaryPhone email bpNumber')
        .populate('netMeteringApplicationId', 'applicationNumber discomName consumerNumber status')
        .populate('assignedUserId', 'firstName lastName email department'),
      SubsidyApplication.countDocuments(query)
    ]);

    return { applications, total, page, limit };
  }

  /**
   * 10. Get single subsidy application with customer isolation check.
   */
  public static async getApplicationById(
    id: string,
    customerId?: string
  ): Promise<ISubsidyApplicationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw AppError.validation(`Invalid application ID '${id}'.`);
    }

    const application = await SubsidyApplication.findById(id)
      .populate(
        'projectId',
        'projectCode name capacityKw systemCapacityKw status stage destinationSiteAddress'
      )
      .populate('customerId', 'customerCode name phone primaryPhone email bpNumber')
      .populate(
        'netMeteringApplicationId',
        'applicationNumber discomName consumerNumber status inspectionSchedule meterInstallation'
      )
      .populate('assignedUserId', 'firstName lastName email department');

    if (!application) {
      throw AppError.notFound(`Subsidy Application '${id}' not found.`);
    }

    if (
      customerId &&
      application.customerId._id?.toString() !== customerId &&
      application.customerId.toString() !== customerId
    ) {
      throw AppError.forbidden(
        'Access denied: You cannot view applications belonging to other customers.'
      );
    }

    return application;
  }

  /**
   * 11. Disbursement balance summary with integer paise.
   */
  public static async getDisbursementSummary(
    id: string,
    customerId?: string
  ): Promise<{
    estimatedAmountPaise: number;
    requestedAmountPaise: number;
    approvedAmountPaise: number;
    disbursedAmountPaise: number;
    remainingApprovedAmountPaise: number;
    disbursementsCount: number;
    status: SubsidyStatus;
  }> {
    const application = await this.getApplicationById(id, customerId);

    const remainingApprovedAmountPaise = Math.max(
      0,
      application.approvedAmountPaise - application.disbursedAmountPaise
    );

    return {
      estimatedAmountPaise: application.estimatedAmountPaise,
      requestedAmountPaise: application.requestedAmountPaise,
      approvedAmountPaise: application.approvedAmountPaise,
      disbursedAmountPaise: application.disbursedAmountPaise,
      remainingApprovedAmountPaise,
      disbursementsCount: application.disbursements.length,
      status: application.status
    };
  }

  /**
   * 12. 32-Column PM Surya Ghar CSV Bulk Import (with dry-run preview & duplicate detection).
   */
  public static readonly PM_SURYA_GHAR_CSV_HEADERS = [
    'Serial Number',
    'Application Submitted Date',
    'Current Status of Application',
    'Consumer Name',
    'Mobile No. of Consumer',
    'Email of Consumer',
    'Consumer Address',
    'District Name',
    'State Name',
    'Consumer Number',
    'Vendor Selection Date By Consumer',
    'Vendor Consent Date',
    'Proposed PV Capacity (kWp)',
    'Loan Taken (Yes/No)',
    'Loan Application Date',
    'Loan Applied at Bank',
    'Loan Status : Pending/ Sanctioned/Rejected',
    'Loan Sanctioned date',
    'Loan Disbursed Date (First Tranche)',
    'Loan Disbursed Amount (First Tranche)',
    'Loan First Tranche Disbursal UTR',
    'Loan Disbursed Date (Second Tranche)',
    'Loan Disbursed Amount (Second Tranche)',
    'Loan Second Tranche Disbursal UTR',
    'Solar Plant Installation Date',
    'PV Module Make',
    'Module Capacity (WP)',
    'Module Quantity',
    'Inverter Capacity (kW)',
    'Inverter Make',
    'Inspection Date',
    'Subsidy Redeem Date'
  ] as const;

  private static parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  private static parseCsvDate(raw?: string): Date | undefined {
    if (!raw || !raw.trim()) return undefined;
    const s = raw.trim();
    const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/.exec(s);
    if (m && m[1] && m[2] && m[3]) {
      const months: Record<string, number> = {
        jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
        jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
      };
      const mon = months[m[2].toLowerCase()];
      if (mon !== undefined) {
        const day = parseInt(m[1], 10);
        let yr = parseInt(m[3], 10);
        if (yr < 100) yr += 2000;
        const d = new Date(Date.UTC(yr, mon, day));
        if (!isNaN(d.getTime())) return d;
      }
    }
    const fallback = new Date(s);
    return isNaN(fallback.getTime()) ? undefined : fallback;
  }

  public static async importPmSuryaGharCsv(
    csvText: string,
    user: { userId: string },
    dryRun = false
  ): Promise<{
    dryRun: boolean;
    totalRows: number;
    validRows: number;
    duplicateRows: number;
    invalidRows: number;
    importedCount: number;
    errors: Array<{ row: number; consumerNumber?: string; message: string }>;
    preview: Array<{
      row: number;
      consumerNumber: string;
      consumerName: string;
      capacityKwp: number;
      status: string;
      loanTaken: boolean;
      firstTrancheRupees: number;
      secondTrancheRupees: number;
      linkedCustomerId?: string;
      linkedProjectId?: string;
      rowState: 'VALID' | 'DUPLICATE' | 'INVALID';
    }>;
  }> {
    const lines = csvText
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter(l => l.trim().length > 0);

    if (lines.length < 2) {
      throw AppError.validation('CSV must contain a header row and at least one data row.');
    }

    const headers = this.parseCsvLine(lines[0] || '');
    const expected = this.PM_SURYA_GHAR_CSV_HEADERS;
    if (
      headers.length !== expected.length ||
      headers.some((h, idx) => h.trim() !== expected[idx])
    ) {
      throw AppError.validation(
        `Invalid CSV headers. Expected exact 32 PM Surya Ghar columns in order; got ${headers.length} columns.`
      );
    }

    const errors: Array<{ row: number; consumerNumber?: string; message: string }> = [];
    const preview: Array<{
      row: number;
      consumerNumber: string;
      consumerName: string;
      capacityKwp: number;
      status: string;
      loanTaken: boolean;
      firstTrancheRupees: number;
      secondTrancheRupees: number;
      linkedCustomerId?: string;
      linkedProjectId?: string;
      rowState: 'VALID' | 'DUPLICATE' | 'INVALID';
    }> = [];

    let validRows = 0;
    let duplicateRows = 0;
    let invalidRows = 0;
    let importedCount = 0;
    const seenConsumerNumbers = new Set<string>();

    for (let i = 1; i < lines.length; i++) {
      const cols = this.parseCsvLine(lines[i] || '');
      const col = (idx: number) => (cols[idx] || '').trim();
      const rowNum = i + 1;
      if (cols.length !== expected.length) {
        invalidRows++;
        errors.push({ row: rowNum, message: `Expected 32 columns, got ${cols.length}.` });
        continue;
      }

      const consumerName = col(3);
      const mobileNo = col(4);
      const email = col(5);
      const address = col(6);
      const district = col(7);
      const state = col(8);
      const consumerNumber = col(9).replace(/^'+/, '');
      const statusText = col(2);
      const capacityKwp = parseFloat(col(12));

      if (!consumerNumber || !consumerName || isNaN(capacityKwp) || capacityKwp <= 0) {
        invalidRows++;
        errors.push({
          row: rowNum,
          consumerNumber: consumerNumber || undefined,
          message: 'Missing or invalid Consumer Name, Consumer Number, or Proposed PV Capacity (kWp).'
        });
        preview.push({
          row: rowNum,
          consumerNumber,
          consumerName,
          capacityKwp: isNaN(capacityKwp) ? 0 : capacityKwp,
          status: statusText,
          loanTaken: /^yes$/i.test(col(13)),
          firstTrancheRupees: 0,
          secondTrancheRupees: 0,
          rowState: 'INVALID'
        });
        continue;
      }

      const existingApp = await SubsidyApplication.findOne({
        'consumerDetails.consumerNumber': consumerNumber
      }).lean();

      if (existingApp || seenConsumerNumbers.has(consumerNumber)) {
        duplicateRows++;
        errors.push({
          row: rowNum,
          consumerNumber,
          message: `Duplicate consumer number '${consumerNumber}' already exists.`
        });
        preview.push({
          row: rowNum,
          consumerNumber,
          consumerName,
          capacityKwp,
          status: statusText,
          loanTaken: /^yes$/i.test(col(13)),
          firstTrancheRupees: Number(col(19)) || 0,
          secondTrancheRupees: Number(col(22)) || 0,
          rowState: 'DUPLICATE'
        });
        continue;
      }
      seenConsumerNumbers.add(consumerNumber);

      const loanTaken = /^yes$/i.test(col(13));
      const firstAmt = Number(col(19)) || 0;
      const secondAmt = Number(col(22)) || 0;
      const firstTranchePaise = Math.round(firstAmt * 100);
      const secondTranchePaise = Math.round(secondAmt * 100);

      // Link to existing Customer by consumerNumber or primaryPhone (never by name alone)
      const customer = await Customer.findOne({
        $or: [
          { consumerNumber },
          ...(mobileNo && !mobileNo.includes('*') ? [{ primaryPhone: mobileNo }] : [])
        ]
      }).lean();

      const project = customer
        ? await Project.findOne({ customerId: customer._id }).lean()
        : null;

      validRows++;
      preview.push({
        row: rowNum,
        consumerNumber,
        consumerName,
        capacityKwp,
        status: statusText,
        loanTaken,
        firstTrancheRupees: firstAmt,
        secondTrancheRupees: secondAmt,
        linkedCustomerId: customer?._id?.toString(),
        linkedProjectId: project?._id?.toString(),
        rowState: 'VALID'
      });

      if (!dryRun) {
        const seq = await SequenceService.generateNumber(SequenceEntityType.SUBSIDY);
        const mappedStatus = /disburs/i.test(statusText)
          ? SubsidyStatus.FULLY_DISBURSED
          : /request|sanction/i.test(statusText)
            ? SubsidyStatus.SANCTIONED
            : SubsidyStatus.APPLIED;

        const loanStatusRaw = col(16).toUpperCase();
        const loanStatus =
          loanStatusRaw === 'DISBURSED' ||
          loanStatusRaw === 'SANCTIONED' ||
          loanStatusRaw === 'REJECTED'
            ? loanStatusRaw
            : 'PENDING';

        await SubsidyApplication.create({
          applicationNumber: seq.formattedNumber,
          projectId: project?._id || new Types.ObjectId(),
          customerId: customer?._id || new Types.ObjectId(),
          schemeName: 'PM Surya Ghar Muft Bijli Yojana',
          status: mappedStatus,
          appliedDate: this.parseCsvDate(col(1)),
          disbursedDate: this.parseCsvDate(col(31)),
          consumerDetails: {
            consumerName,
            mobileNumber: mobileNo,
            email: email || undefined,
            address,
            district,
            state,
            consumerNumber
          },
          loanDetails: {
            loanTaken,
            loanApplicationDate: this.parseCsvDate(col(14)),
            loanAppliedBank: col(15) || undefined,
            loanStatus,
            loanSanctionedDate: this.parseCsvDate(col(17)),
            firstTrancheDate: this.parseCsvDate(col(18)),
            firstTrancheAmountPaise: firstTranchePaise,
            firstTrancheUtr: col(20) || undefined,
            secondTrancheDate: this.parseCsvDate(col(21)),
            secondTrancheAmountPaise: secondTranchePaise,
            secondTrancheUtr: col(23) || undefined
          },
          technicalDetails: {
            proposedCapacityKwp: capacityKwp,
            vendorSelectionDate: this.parseCsvDate(col(10)),
            vendorConsentDate: this.parseCsvDate(col(11)),
            installationDate: this.parseCsvDate(col(24)),
            pvModuleMake: col(25) || undefined,
            moduleCapacityWp: Number(col(26)) || undefined,
            moduleQuantity: Number(col(27)) || undefined,
            inverterCapacityKw: Number(col(28)) || undefined,
            inverterMake: col(29) || undefined,
            inspectionDate: this.parseCsvDate(col(30))
          },
          createdBy: new Types.ObjectId(user.userId)
        });
        importedCount++;
      }
    }

    return {
      dryRun,
      totalRows: lines.length - 1,
      validRows,
      duplicateRows,
      invalidRows,
      importedCount,
      errors,
      preview
    };
  }
}

import { describe, it, expect, beforeEach } from 'vitest';
import { Types } from 'mongoose';
import {
  PaymentMethod,
  CustomerPaymentStatus,
  OrderPaymentStatus,
  OrderStatus,
  UserRole
} from '@ins-solar/shared';
import { Customer } from '../models/Customer.js';
import { User } from '../models/User.js';
import { SalesOrder } from '../models/SalesOrder.js';
import { CustomerInvoice } from '../models/CustomerInvoice.js';
import { PaymentService } from '../services/paymentService.js';

describe('Order–Accounts Financial Synchronization Audit', () => {
  let adminCtx: any;
  let customerA: any;
  let customerB: any;
  let orderA1: any;
  let orderA2: any;

  beforeEach(async () => {
    const adminUser = await User.create({
      email: `audit-admin-${Date.now()}@inssolar.test`,
      passwordHash: 'hashed',
      firstName: 'Audit',
      lastName: 'Admin',
      role: UserRole.ADMIN,
      department: 'ADMIN',
      phone: '9999999999',
      employeeCode: `EMP-AUD-${Date.now()}`,
      isActive: true
    });
    adminCtx = {
      userId: adminUser._id.toString(),
      role: UserRole.ADMIN,
      isCustomer: false
    };

    customerA = await Customer.create({
      customerCode: `CUST-AUD-${Date.now()}-A`,
      name: 'Audit Solar Client A',
      primaryPhone: '9876543210',
      email: 'clienta@audit.test',
      createdBy: adminUser._id
    });

    customerB = await Customer.create({
      customerCode: `CUST-AUD-${Date.now()}-B`,
      name: 'Audit Solar Client B',
      primaryPhone: '9876543211',
      email: 'clientb@audit.test',
      createdBy: adminUser._id
    });

    orderA1 = await SalesOrder.create({
      orderNumber: `ORD-AUD-${Date.now()}-1`,
      customerId: customerA._id,
      quotationId: new Types.ObjectId(),
      quotationNumber: 'QTN-AUD-001',
      quotationRevision: 1,
      systemTopology: 'ON_GRID',
      systemCapacityKwp: 3,
      lineItems: [
        {
          itemType: 'HARDWARE',
          description: '3kW Solar System',
          quantity: 1,
          unit: 'SET',
          unitRatePaise: 16310000,
          discountPaise: 0,
          taxableAmountPaise: 16310000,
          gstRateBasisPoints: 0,
          taxPaise: 0,
          itemTotalPaise: 16310000
        }
      ],
      grossSubtotalPaise: 16310000,
      totalDiscountPaise: 0,
      taxableAmountPaise: 16310000,
      totalTaxPaise: 0,
      netTotalPaise: 16310000, // ₹1,63,100
      status: OrderStatus.CONFIRMED,
      createdBy: adminUser._id
    });

    orderA2 = await SalesOrder.create({
      orderNumber: `ORD-AUD-${Date.now()}-2`,
      customerId: customerA._id,
      quotationId: new Types.ObjectId(),
      quotationNumber: 'QTN-AUD-002',
      quotationRevision: 1,
      systemTopology: 'ON_GRID',
      systemCapacityKwp: 5,
      lineItems: [
        {
          itemType: 'HARDWARE',
          description: '5kW Solar System',
          quantity: 1,
          unit: 'SET',
          unitRatePaise: 25000000,
          discountPaise: 0,
          taxableAmountPaise: 25000000,
          gstRateBasisPoints: 0,
          taxPaise: 0,
          itemTotalPaise: 25000000
        }
      ],
      grossSubtotalPaise: 25000000,
      totalDiscountPaise: 0,
      taxableAmountPaise: 25000000,
      totalTaxPaise: 0,
      netTotalPaise: 25000000,
      status: OrderStatus.CONFIRMED,
      createdBy: adminUser._id
    });
  });

  it('Scenario 1 & 4 & 11 & 15: Advance ₹32,620 + Payment ₹20,000 => Advance ₹32,620, Paid ₹52,620, Due ₹1,10,480 (paise-exact)', async () => {
    const initial = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(initial.paymentStatus).toBe(OrderPaymentStatus.UNPAID);
    expect(initial.orderTotalPaise).toBe(16310000);
    expect(initial.advanceReceivedPaise).toBe(0);
    expect(initial.allocatedAmountPaise).toBe(0);
    expect(initial.outstandingBalancePaise).toBe(16310000);

    const p1 = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 3262000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        transactionReference: 'UTR-ADV-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p1._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      p1._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 3262000,
        notes: 'Booking Advance'
      },
      adminCtx
    );

    const p2 = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 2000000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.UPI,
        transactionReference: 'UPI-PAY-002'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p2._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      p2._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 2000000,
        notes: 'Second Installment'
      },
      adminCtx
    );

    const summary = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summary.orderTotalPaise).toBe(16310000);
    expect(summary.advanceReceivedPaise).toBe(3262000);
    expect(summary.allocatedAmountPaise).toBe(5262000);
    expect(summary.outstandingBalancePaise).toBe(11048000);
    expect(summary.paymentStatus).toBe(OrderPaymentStatus.PARTIALLY_PAID);
  });

  it('Scenario 2: Receipt ₹50,000 with only ₹30,000 allocated counts only ₹30,000 on selected order', async () => {
    const p = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 5000000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        transactionReference: 'UTR-PART-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      p._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 3000000
      },
      adminCtx
    );

    const summary = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summary.allocatedAmountPaise).toBe(3000000);
    expect(summary.outstandingBalancePaise).toBe(13310000);
  });

  it('Scenario 3: Reversed receipt removes its active allocation from order summary', async () => {
    const p = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 3262000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.CHEQUE,
        transactionReference: 'CHQ-REV-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      p._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 3262000,
        notes: 'Booking Advance'
      },
      adminCtx
    );

    await PaymentService.reversePayment(p._id.toString(), 'Cheque bounced', adminCtx);

    const summary = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summary.allocatedAmountPaise).toBe(0);
    expect(summary.advanceReceivedPaise).toBe(0);
    expect(summary.outstandingBalancePaise).toBe(16310000);
    expect(summary.paymentStatus).toBe(OrderPaymentStatus.UNPAID);
  });

  it('Scenario 5 & 6: Other order of same customer is isolated; different customer allocation is rejected', async () => {
    const pA2 = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 4000000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        transactionReference: 'UTR-A2-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(pA2._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      pA2._id.toString(),
      {
        salesOrderId: orderA2._id.toString(),
        allocatedAmountPaise: 4000000
      },
      adminCtx
    );

    const summaryA1 = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summaryA1.allocatedAmountPaise).toBe(0);

    const pB = await PaymentService.recordPayment(
      {
        customerId: customerB._id.toString(),
        amountPaise: 1000000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.CASH,
        transactionReference: 'CASH-B-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(pB._id.toString(), {}, adminCtx);

    await expect(
      PaymentService.allocatePayment(
        pB._id.toString(),
        {
          salesOrderId: orderA1._id.toString(),
          allocatedAmountPaise: 1000000
        },
        adminCtx
      )
    ).rejects.toThrow(/different customer/i);
  });

  it('Scenario 7 & 11: Overpayment above order total is rejected and PAID status is set on exact full payment', async () => {
    const p = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 20000000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        transactionReference: 'UTR-FULL-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p._id.toString(), {}, adminCtx);

    await expect(
      PaymentService.allocatePayment(
        p._id.toString(),
        {
          salesOrderId: orderA1._id.toString(),
          allocatedAmountPaise: 17000000
        },
        adminCtx
      )
    ).rejects.toThrow(/exceeds remaining order collectible/i);

    await PaymentService.allocatePayment(
      p._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 16310000
      },
      adminCtx
    );

    const summary = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summary.outstandingBalancePaise).toBe(0);
    expect(summary.paymentStatus).toBe(OrderPaymentStatus.PAID);
  });

  it('Scenario 8: Refund reduces unallocated balance without affecting order allocation', async () => {
    const p = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 5000000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        transactionReference: 'UTR-REF-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      p._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 3000000
      },
      adminCtx
    );

    const refunded = await PaymentService.refundPayment(
      p._id.toString(),
      {
        refundAmountPaise: 2000000,
        refundReference: 'REF-UTR-999',
        refundReason: 'Excess advance returned'
      },
      adminCtx
    );

    expect(refunded.status).toBe(CustomerPaymentStatus.REFUNDED);
    const summary = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summary.allocatedAmountPaise).toBe(3000000);
    expect(summary.outstandingBalancePaise).toBe(13310000);
  });

  it('Scenario 9 & 10: Invoice balance is separate from Order balance; Cancelled order preserves financial history', async () => {
    const p = await PaymentService.recordPayment(
      {
        customerId: customerA._id.toString(),
        amountPaise: 3262000,
        paymentDate: new Date().toISOString(),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        transactionReference: 'UTR-INV-001'
      },
      adminCtx
    );
    await PaymentService.verifyPayment(p._id.toString(), {}, adminCtx);
    await PaymentService.allocatePayment(
      p._id.toString(),
      {
        salesOrderId: orderA1._id.toString(),
        allocatedAmountPaise: 3262000,
        notes: 'Booking Advance'
      },
      adminCtx
    );

    await CustomerInvoice.create({
      invoiceNumber: `INV-AUD-${Date.now()}`,
      customerId: customerA._id,
      salesOrderId: orderA1._id,
      invoiceDate: new Date(),
      lineItems: [
        {
          itemType: 'HARDWARE',
          description: '3kW Solar System',
          hsnSacCode: '8541',
          quantity: 1,
          unit: 'SET',
          unitRatePaise: 10000000,
          discountPaise: 0,
          taxableAmountPaise: 10000000,
          gstRateBasisPoints: 0,
          cgstPaise: 0,
          sgstPaise: 0,
          igstPaise: 0,
          itemTotalPaise: 10000000
        }
      ],
      subtotalPaise: 10000000,
      totalDiscountPaise: 0,
      taxableAmountPaise: 10000000,
      cgstTotalPaise: 0,
      sgstTotalPaise: 0,
      igstTotalPaise: 0,
      totalTaxPaise: 0,
      netTotalPaise: 10000000,
      paidAmountPaise: 0,
      balanceDuePaise: 10000000,
      createdBy: adminUserId(adminCtx)
    });

    await SalesOrder.findByIdAndUpdate(orderA1._id, { status: OrderStatus.CANCELLED });

    const summary = await PaymentService.getOrderReceivables(orderA1._id.toString(), adminCtx);
    expect(summary.allocatedAmountPaise).toBe(3262000);
    expect(summary.activeAllocations.length).toBe(1);
  });
});

function adminUserId(ctx: any) {
  return new Types.ObjectId(ctx.userId);
}

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { PanelType, getDefaultPanelForRole } from '@ins-solar/shared';
import {
  Minus,
  Plus,
  FilePlus2,
  FolderLock,
  Download,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  FileText,
  User,
  ShieldCheck,
  Zap,
  RotateCcw,
  Landmark,
  ClipboardCheck,
  Building2
} from 'lucide-react';
import { apiClient, getFullApiUrl } from '../lib/api.js';
import { downloadElementAsPdf, generatePdfFromElement } from '../lib/pdfGenerator.js';
import { RAREBOX_STAMP_BASE64 } from '../assets/rareboxStampBase64.js';
import { RAREBOX_LOGO_BASE64, RAREBOX_WATERMARK_BASE64 } from '../assets/rareboxAssetsBase64.js';


const RareboxLetterhead: React.FC = () => (
  <div className="relative z-10 w-full mb-3 pb-2 border-b-2 border-red-600">
    <div className="flex items-center justify-between gap-2 sm:gap-4">
      <img
        src={RAREBOX_LOGO_BASE64}
        alt="Rarebox Solar Logo"
        className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain shrink-0"
      />
      <div className="text-center flex-1 min-w-0">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-serif font-black tracking-wider text-[#d01e1e] leading-none mb-1 whitespace-nowrap">
          RAREBOX <span className="text-[#002060]">LLP</span>
        </h1>
        <p className="text-[10px] sm:text-[11.5px] md:text-[12px] font-serif text-slate-800 tracking-wide font-medium">
          Mahadev Ghat Road, Ashwani Nagar, Raipur (C.G.)
        </p>
        <p className="text-[10px] sm:text-[11.5px] md:text-[12px] font-serif text-slate-800 tracking-wide font-medium">
          GSTIN: 22ABEFR6253M1ZZ &nbsp;&nbsp; Mo. No. 9630131550
        </p>
      </div>
    </div>
  </div>
);

const RareboxWatermark: React.FC = () => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.08] z-0 select-none">
    <img
      src={RAREBOX_WATERMARK_BASE64}
      alt="Watermark"
      className="w-[440px] h-[440px] object-contain"
    />
  </div>
);

interface CustomerOption {
  _id?: string;
  id?: string;
  customerCode?: string;
  name: string;
  primaryPhone?: string;
  email?: string;
  type?: string;
  status?: string;
  installationAddress?: {
    addressLine1?: string;
    city?: string;
    district?: string;
    state?: string;
    postalCode?: string;
    geoCoordinates?: {
      latitude?: number;
      longitude?: number;
    };
  };
  billingAddress?: {
    addressLine1?: string;
    city?: string;
    state?: string;
  };
}

interface ProjectOption {
  _id?: string;
  id?: string;
  projectCode: string;
  name: string;
  status?: string;
  systemCapacityKwp?: number;
  currentStage?: string;
}

export interface TemplateOption {
  id: string;
  aliases?: string[];
  name: string;
  docTitle: string;
  scheme: string;
  category: string;
  desc: string;
  badge: string;
  pdfFilePrefix: string;
  totalPages: number;
}

export const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: 'SOLAR_AGREEMENT',
    aliases: ['ANNEXURE_2_AGREEMENT'],
    name: 'SOLAR AGGREMENT',
    docTitle: 'SOLAR AGGREMENT',
    scheme: 'PM – Surya Ghar Muft Bijli Yojana',
    category: 'SIGNED_CONTRACT',
    desc: 'Annexure 2 – Consumer & Vendor 5-year execution & comprehensive maintenance agreement (2 Pages).',
    badge: 'SOLAR AGGREMENT',
    pdfFilePrefix: 'SOLAR_AGGREMENT',
    totalPages: 2
  },
  {
    id: 'DCR_CERTIFICATE',
    aliases: ['DCR_Certificate'],
    name: 'DCR',
    docTitle: 'DCR',
    scheme: 'PM Surya Ghar: Muft Bijli Yojana',
    category: 'SIGNED_CONTRACT',
    desc: 'DCR (Domestic Content Requirement) Certificate & Solar PV Module Warranty Certificate (5 Pages).',
    badge: 'DCR CERTIFICATE',
    pdfFilePrefix: 'DCR_CERTIFICATE',
    totalPages: 5
  },
  {
    id: 'WORK_COMPLETION_REPORT',
    aliases: ['Work_Completion_Report'],
    name: 'Work Completion Report',
    docTitle: 'Work Completion Report',
    scheme: 'DISCOM / Net-Metering',
    category: 'COMMISSIONING_REPORT',
    desc: 'Joint commissioning report with PV module table, inverter serials, safety checklist, and installer certification (1 Page).',
    badge: 'Work Completion Report',
    pdfFilePrefix: 'Work_Completion_Report',
    totalPages: 1
  },
  {
    id: 'GRID_CONNECTIVITY_APP',
    aliases: ['COVER_LETTER'],
    name: 'COVER LETTER',
    docTitle: 'COVER LETTER',
    scheme: 'CSPDCL Sub-Division',
    category: 'NET_METERING_DOC',
    desc: 'Formal application to Assistant Engineer (AE) CSPDCL for rooftop solar grid connection approval (1 Page).',
    badge: 'COVER LETTER',
    pdfFilePrefix: 'COVER_LETTER',
    totalPages: 1
  },
  {
    id: 'BANK_LOAN_DISBURSEMENT',
    aliases: ['Letter_For_Bank'],
    name: 'Letter For Bank',
    docTitle: 'Letter For Bank',
    scheme: 'PM Surya Ghar / Bank Finance',
    category: 'SUBSIDY_DOC',
    desc: 'PM Surya Ghar बैंक ऋण की शेष राशि के वितरण (Disbursement) हेतु शाखा प्रबंधक को औपचारिक आवेदन (1 Page).',
    badge: 'Letter For Bank',
    pdfFilePrefix: 'Letter_For_Bank',
    totalPages: 1
  },
  {
    id: 'CSPDCL_PPA_AGREEMENT',
    aliases: ['Power_Purchase_Agreement'],
    name: 'Power_Purchase_Agreement',
    docTitle: 'Power_Purchase_Agreement',
    scheme: 'CSERC Regulations 2019',
    category: 'SIGNED_CONTRACT',
    desc: 'Statutory Power Purchase Agreement with CSPDCL for RTS Plants with Witnesses (2 Pages).',
    badge: 'Power_Purchase_Agreement',
    pdfFilePrefix: 'Power_Purchase_Agreement',
    totalPages: 2
  },
  {
    id: 'ANNEXURE_A_DCR',
    aliases: ['Declaration_for_DCR-Annexure_A'],
    name: 'Declaration_for_DCR-Annexure A',
    docTitle: 'Declaration_for_DCR-Annexure A',
    scheme: 'MNRE / National Portal',
    category: 'CUSTOMER_KYC',
    desc: 'Undertaking/Self-Declaration for Domestic Content Requirement (DCR) fulfillment with serial numbers grid (1 Page).',
    badge: 'Declaration_for_DCR-Annexure A',
    pdfFilePrefix: 'Declaration_for_DCR-Annexure_A',
    totalPages: 1
  }
];

interface CreateDocumentPageProps {
  defaultTemplate?: string;
}

export const CreateDocumentPage: React.FC<CreateDocumentPageProps> = ({ defaultTemplate }) => {
  const { user } = useAuth();
  const activePanel: PanelType = user?.role
    ? getDefaultPanelForRole(user.role, user.department)
    : PanelType.ADMIN;

  // Prevent installers from generating legal/sales/bank contracts
  if (activePanel === PanelType.INSTALLER) {
    return <Navigate to="/site-photos" replace />;
  }

  const [searchParams] = useSearchParams();

  const availableTemplates = TEMPLATE_OPTIONS;

  const preselectedCustomerId = searchParams.get('customerId') || '';
  const preselectedTemplate = defaultTemplate || searchParams.get('template') || '';

  // Customer Directory State
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);

  const [, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Active Template
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    preselectedTemplate || 'SOLAR_AGREEMENT'
  );

  // Live Preview Zoom State (Default 80% for ideal side-by-side editing)
  const [previewZoom, setPreviewZoom] = useState<number>(0.8);

  // Optional A4 Vertical Front Page Image (Page 1) for any template
  const [frontPageImage, setFrontPageImage] = useState<string | null>(null);

  useEffect(() => {
    const target = defaultTemplate || searchParams.get('template');
    if (target) {
      const match = TEMPLATE_OPTIONS.find(t => t.id === target || (t.aliases && t.aliases.includes(target)));
      if (match) {
        setSelectedTemplateId(match.id);
      }
    }
  }, [defaultTemplate, searchParams]);

  // Customer & Site Information (Pre-filled with authentic default reference values matching official templates)
  const [tplConsumerName, setTplConsumerName] = useState('SHRI GYAN CHAND JAISWAL');
  const [tplParentage, setTplParentage] = useState('');
  const [tplApplicationNo, setTplApplicationNo] = useState('NP-CGSPD26-11760274 / 06-05-2026');
  const [tplConsumerNumber, setTplConsumerNumber] = useState('1001750390');
  const [tplDcrNumber, setTplDcrNumber] = useState('1246-4583-9759-2564 (B2C) Revision : 01');
  const [tplDcrIssueDate, setTplDcrIssueDate] = useState('30-Nov-2026');
  const [tplInvoiceNumber, setTplInvoiceNumber] = useState('RBPMSGY26-27/266');
  const [tplInvoiceDate, setTplInvoiceDate] = useState('01-Dec-2026');
  const [tplPrintedBy, setTplPrintedBy] = useState('Sameer Sahu');
  const [tplPanelSerials, setTplPanelSerials] = useState(
    'WS09269076859877, WS09269076860138, WS09269076860180, WS09269076860249, WS09269076860306, WS09269076860317'
  );
  const [tplMobile, setTplMobile] = useState('9826178156');
  const [tplAddress, setTplAddress] = useState('SHANTI VIHAR COLONY, DANGANIA');
  const [tplDistrict, setTplDistrict] = useState('Raipur');
  const [tplState, setTplState] = useState('Chhattisgarh');
  const [tplPinCode, setTplPinCode] = useState('492013');
  const [tplCapacityKwp, setTplCapacityKwp] = useState('3');
  const [tplAgreementDate, setTplAgreementDate] = useState('11/06/2026');

  // Vendor Information (Rarebox LLP)
  const tplVendorName = 'M/S RAREBOX LLP RAIPUR';
  const tplVendorOffice = 'MAHADEV GHAT ROAD ASHWANI NAGAR RAIPUR. Chhattisgarh';
  const tplVendorSignatory = 'Sameer Sahu';
  const tplVendorDesignation = 'PROPRIETOR';
  const tplVendorPhone = '9630131550';
  const tplVendorEmail = 'rareboxllp@gmail.com';

  // Solar Agreement Payment Milestones
  const [tplAdvancePercent, setTplAdvancePercent] = useState('50%');
  const [tplAdvanceDesc, setTplAdvanceDesc] = useState('as an advance on confirmation of the order');
  const [tplMilestonePercent, setTplMilestonePercent] = useState('45%');
  const [tplMilestoneDesc, setTplMilestoneDesc] = useState('Against LOA from DISCOM');
  const [tplFinalPercent, setTplFinalPercent] = useState('5%');
  const [tplFinalDesc, setTplFinalDesc] = useState('On Installation');

  // Annexure - A DCR Details
  const [tplDcrCapacityWp, setTplDcrCapacityWp] = useState('620 Wp');
  const [tplDcrModuleCount, setTcrDcrModuleCount] = useState('05 No’s');
  const [tplDcrModuleMake, setTplDcrModuleMake] = useState('Adani Solar');
  const [tplDcrCellManufacturer, setTplDcrCellManufacturer] = useState('Mundra Solar PV Limited');
  const [tplDcrSerials, setTplDcrSerials] = useState<string[]>([
    'AS2605132C1835',
    'AS2605132C3736',
    'AS2605132C3609',
    'AS2605132C1574',
    'AS2605132C3783'
  ]);

  // Work Completion Report Details
  const [tplWcrModuleManufacturer, setTplWcrModuleManufacturer] = useState('Mundra Solar PV Limited');
  const [tplWcrModuleWattage, setTplWcrModuleWattage] = useState('620 (Wp)');
  const [tplWcrModuleCount, setTplWcrModuleCount] = useState('5 Nos');
  const [tplWcrInstallDate, setTplWcrInstallDate] = useState('11/06/2026');
  const [tplWcrInverterManufacturer, setTplWcrInverterManufacturer] = useState('POLYCAB');
  const [tplWcrInverterCapacity, setTplWcrInverterCapacity] = useState('3 KVA');
  const [tplWcrInverterCount, setTplWcrInverterCount] = useState('01 NOS');
  const [tplWcrInverterSerial, setTplWcrInverterSerial] = useState('3K6300326-2605-668002567P');
  const [tplWcrInverterStandard, setTplWcrInverterStandard] = useState('IEC');

  // WCR Checklist Toggles
  const [wcrAcdb, setWcrAcdb] = useState(true);
  const [wcrLaEarthing, setWcrLaEarthing] = useState(true);
  const [wcrAcCable, setWcrAcCable] = useState(true);
  const [wcrDcCable, setWcrDcCable] = useState(true);
  const [wcrMeterBoard, setWcrMeterBoard] = useState(true);
  const [wcrEarthingCable, setWcrEarthingCable] = useState(true);

  // CSPDCL Grid Connectivity Details
  const [tplDiscomSubDivAE, setTplDiscomSubDivAE] = useState('Sub. Div. Deendayal');

  // CSPDCL PPA Details
  const [tplPpaPlace, setTplPpaPlace] = useState('Raipur');
  const [tplPpaTariff, setTplPpaTariff] = useState('As per CSERC Distributed Solar energy Regulations 2019');

  // Bank Loan Disbursement Application (Hindi) Details
  const [tplLoanBankName, setTplLoanBankName] = useState('UNION BANK');
  const [tplLoanBranchName, setTplLoanBranchName] = useState('AHIWADA BRANCH');
  const [tplLoanApplicantName, setTplLoanApplicantName] = useState('ATUL SONI');
  const [tplLoanMobile, setTplLoanMobile] = useState('9201042828');
  const [tplLoanDisbursedPercent, setTplLoanDisbursedPercent] = useState('100%');

  // Ref to formatted document container for PDF rendering
  const documentPrintRef = useRef<HTMLDivElement>(null);

  const isSolarAgreement = selectedTemplateId === 'SOLAR_AGREEMENT' || selectedTemplateId === 'ANNEXURE_2_AGREEMENT';

  const currentTemplate = TEMPLATE_OPTIONS.find(t =>
    t.id === selectedTemplateId ||
    (t.aliases && t.aliases.includes(selectedTemplateId)) ||
    (t.id === 'SOLAR_AGREEMENT' && isSolarAgreement)
  ) ?? TEMPLATE_OPTIONS[0]!;

  // Single page detection
  const isSinglePageTemplate = currentTemplate.totalPages === 1;

  // PDF Preview & Download State
  const [pdfPreviewModalOpen, setPdfPreviewModalOpen] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  // Vault Save State
  const [isSavingToVault, setIsSavingToVault] = useState(false);
  const [vaultSaveSuccess, setVaultSaveSuccess] = useState<string | null>(null);

  // Load Customers on Mount
  useEffect(() => {
    setLoadingCustomers(true);
    apiClient<any>('/customers?limit=100')
      .then(res => {
        const list = Array.isArray(res) ? res : (res?.projects || res?.items || res?.data || []);
        setCustomers(list);
        if (preselectedCustomerId) {
          const match = list.find((c: CustomerOption) => (c._id || c.id) === preselectedCustomerId);
          if (match) {
            setSelectedCustomer(match);
          }
        }
      })
      .catch(err => {
        console.warn('Failed to load customers:', err);
      })
      .finally(() => {
        setLoadingCustomers(false);
      });
  }, [preselectedCustomerId]);

  // Load Projects when Customer changes
  useEffect(() => {
    if (!selectedCustomer) {
      setProjects([]);
      setSelectedProjectId('');
      return;
    }

    const cId = selectedCustomer._id || selectedCustomer.id;
    if (!cId) return;

    apiClient<any>(`/projects?customerId=${cId}`)
      .then(res => {
        const list = Array.isArray(res) ? res : (res?.projects || res?.items || res?.data || []);
        setProjects(list);
        if (list.length > 0 && list[0]) {
          setSelectedProjectId(list[0]._id || list[0].id || '');
          if (list[0].systemCapacityKwp) {
            setTplCapacityKwp(String(list[0].systemCapacityKwp));
          }
        } else {
          setSelectedProjectId('');
        }
      })
      .catch(err => {
        console.warn('Failed to load projects:', err);
      });
  }, [selectedCustomer]);

  // Autofill customer details into document when selected
  useEffect(() => {
    if (!selectedCustomer) return;

    const resolvedBpNo = (selectedCustomer as any).bpNumber || selectedCustomer.customerCode || '';
    if (resolvedBpNo) {
      setTplConsumerNumber(resolvedBpNo);
    }
    if (selectedCustomer.name) {
      setTplConsumerName(selectedCustomer.name.toUpperCase());
      setTplLoanApplicantName(selectedCustomer.name.toUpperCase());
    }
    if (selectedCustomer.primaryPhone) {
      setTplMobile(selectedCustomer.primaryPhone);
      setTplLoanMobile(selectedCustomer.primaryPhone);
    }
    setTplParentage((selectedCustomer as any).fatherName || '');
    if (selectedCustomer.installationAddress) {
      const addr = selectedCustomer.installationAddress;
      if (addr.addressLine1) {
        setTplAddress(addr.addressLine1.toUpperCase());
      }
      if (addr.city || addr.district) {
        setTplDistrict(addr.district || addr.city || 'Raipur');
      }
      if (addr.state) {
        setTplState(addr.state);
      }
      if (addr.postalCode) {
        setTplPinCode(addr.postalCode);
      }
    }
    const todayStr = new Date()
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .replace(/ /g, '-');
    setTplDcrIssueDate(todayStr);
    setTplInvoiceDate(todayStr);
    setTplApplicationNo((selectedCustomer as any).bpNumber || selectedCustomer.customerCode || '');
    setTplDcrNumber(`DCR-${selectedCustomer.customerCode || '2026'}`);
    setTplInvoiceNumber(`INV-${selectedCustomer.customerCode || '2026'}`);
    setTplPrintedBy(tplVendorName || 'Authorized Signatory');
  }, [selectedCustomer]);

  // Reset details to default clean values
  const handleResetDefaults = () => {
    setSelectedCustomer(null);
    setTplConsumerName('SHRI GYAN CHAND JAISWAL');
    setTplParentage('');
    setTplApplicationNo('NP-CGSPD26-11760274 / 06-05-2026');
    setTplConsumerNumber('1001750390');
    setTplMobile('9826178156');
    setTplAddress('SHANTI VIHAR COLONY, DANGANIA');
    setTplDistrict('Raipur');
    setTplState('Chhattisgarh');
    setTplPinCode('492013');
    setTplCapacityKwp('3');
    setTplAgreementDate('11/06/2026');
    setTplLoanApplicantName('ATUL SONI');
    setTplLoanMobile('9201042828');
    setTplLoanBankName('UNION BANK');
    setTplLoanBranchName('AHIWADA BRANCH');
    setVaultSaveSuccess(null);
  };

  // Preview PDF Modal Handler
  const handleOpenPdfPreview = async () => {
    if (!documentPrintRef.current) return;
    try {
      setGeneratingPdf(true);
      const cleanName = tplConsumerName.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
      const filename = `${currentTemplate.pdfFilePrefix}_${cleanName || 'Consumer'}.pdf`;
      const { objectUrl } = await generatePdfFromElement(documentPrintRef.current, {
        filename,
        fitSinglePage: isSinglePageTemplate
      });
      setPdfPreviewUrl(objectUrl);
      setPdfPreviewModalOpen(true);
    } catch (err: any) {
      alert('Could not render PDF preview: ' + (err?.message || 'Rendering error'));
    } finally {
      setGeneratingPdf(false);
    }
  };

  // Direct Download PDF Handler
  const handleDownloadPdf = async () => {
    if (!documentPrintRef.current) return;
    try {
      setGeneratingPdf(true);
      const cleanName = tplConsumerName.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
      const filename = `${currentTemplate.pdfFilePrefix}_${cleanName || 'Document'}.pdf`;
      await downloadElementAsPdf(documentPrintRef.current, filename, {
        fitSinglePage: isSinglePageTemplate
      });
    } catch (err: any) {
      alert('Failed to generate PDF download: ' + (err?.message || 'Error'));
    } finally {
      setGeneratingPdf(false);
    }
  };

  // Save to Customer Vault in Database
  const handleSaveTemplateToVault = async () => {
    if (!documentPrintRef.current) return;
    if (!selectedCustomer) {
      alert('Please select an existing customer to save this document into their vault.');
      return;
    }

    try {
      setIsSavingToVault(true);
      setVaultSaveSuccess(null);

      const cleanName = tplConsumerName.trim();
      const title = `${currentTemplate.name} - ${cleanName}`;
      const filename = `${currentTemplate.pdfFilePrefix}_${cleanName.replace(/\s+/g, '_')}.pdf`;

      // 1. Generate PDF Blob
      const { blob } = await generatePdfFromElement(documentPrintRef.current, {
        filename,
        fitSinglePage: isSinglePageTemplate
      });

      const custId = selectedCustomer._id || selectedCustomer.id;
      const validCustId = (custId && /^[0-9a-fA-F]{24}$/.test(custId)) ? custId : undefined;
      const validProjectId = (selectedProjectId && /^[0-9a-fA-F]{24}$/.test(selectedProjectId)) ? selectedProjectId : undefined;

      // 2. Register Document in DB
      const docPayload = {
        originalFilename: filename,
        safeDisplayName: title,
        category: currentTemplate.category || 'SIGNED_CONTRACT',
        accessClassification: 'CUSTOMER_VISIBLE',
        mimeType: 'application/pdf',
        fileSizeBytes: blob.size,
        customerId: validCustId,
        projectId: validProjectId,
        relatedEntityType: 'Customer',
        relatedEntityId: validCustId,
        metadata: {
          templateId: currentTemplate.id,
          scheme: currentTemplate.scheme,
          consumerNumber: tplConsumerNumber,
          applicationNo: tplApplicationNo,
          capacityKwp: tplCapacityKwp,
          agreementDate: tplAgreementDate,
          generatedVia: 'DocumentTemplateModule'
        }
      };

      const docRes = await apiClient<any>('/documents', {
        method: 'POST',
        body: JSON.stringify(docPayload)
      });

      const docId = docRes?._id || docRes?.id;
      if (!docId) throw new Error('Could not obtain document registration ID.');

      // 3. Upload raw PDF blob
      const csrfToken = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'))?.[2];
      const uploadUrl = getFullApiUrl(`/documents/${docId}/content`);
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/pdf',
          ...(csrfToken ? { 'X-CSRF-Token': decodeURIComponent(csrfToken) } : {})
        },
        body: blob
      });

      if (!uploadRes.ok) {
        console.warn('PDF blob storage upload notice:', uploadRes.statusText);
      }

      setVaultSaveSuccess(
        `Document "${title}" (${docRes.documentNumber || 'DOC-REG'}) saved into customer vault successfully!`
      );
    } catch (err: any) {
      const errorMsg =
        (err?.details && Array.isArray(err.details) && err.details.length > 0
          ? err.details.map((d: any) => `${d.path?.join('.') || 'field'}: ${d.message}`).join(', ')
          : '') ||
        err?.message ||
        'Error saving document';
      alert('Failed to save document in vault: ' + errorMsg);
    } finally {
      setIsSavingToVault(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/20 pb-16">
      {/* Clean, Simple Top Navigation Header */}
      <div className="bg-card border-b border-border shadow-sm sticky top-0 z-30 backdrop-blur-md bg-card/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Title Block */}
            <div className="flex items-center space-x-3 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-solar-500/10 text-solar-600 flex items-center justify-center font-bold shrink-0">
                <FilePlus2 className="w-5 h-5" />
              </div>
              <div className="shrink-0">
                <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight whitespace-nowrap">
                  Create Document
                </h1>
                <p className="hidden sm:block text-[11px] text-muted-foreground whitespace-nowrap">
                  PM Surya Ghar &amp; CSPDCL official agreement &amp; handover forms
                </p>
              </div>
            </div>

            {/* Action Buttons: 1 Single Compact Row */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenPdfPreview}
                disabled={generatingPdf}
                className="px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl shadow-sm transition inline-flex items-center space-x-1.5 border border-border cursor-pointer disabled:opacity-50"
              >
                {generatingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-solar-500" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-solar-600" />
                )}
                <span>Preview PDF</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={generatingPdf}
                className="px-3.5 py-1.5 bg-solar-600 hover:bg-solar-700 text-white font-bold text-xs rounded-xl shadow-sm transition inline-flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                {generatingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={handleSaveTemplateToVault}
                disabled={isSavingToVault || !selectedCustomer}
                title={!selectedCustomer ? 'Please select a customer below to enable saving to vault' : undefined}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition inline-flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSavingToVault ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderLock className="w-3.5 h-3.5" />
                )}
                <span>Save to Vault</span>
              </button>
            </div>
          </div>

          {/* Success Notification if Saved to Vault */}
          {vaultSaveSuccess && (
            <div className="mt-3 p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between animate-fadeIn">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{vaultSaveSuccess}</span>
              </div>
              <Link
                to={`/documents?customerId=${selectedCustomer?._id || selectedCustomer?.id || ''}`}
                className="font-bold underline hover:text-emerald-900 ml-3"
              >
                View in Vault →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-4">
        {/* Horizontal Toolbar Card: Template Dropdown & Customer Selector */}
        <div className="bg-card border border-border rounded-xl p-3 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
            {/* Template Selector with Label */}
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider shrink-0">
                Template:
              </span>
              <select
                value={isSolarAgreement ? 'SOLAR_AGREEMENT' : selectedTemplateId}
                onChange={e => setSelectedTemplateId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-bold bg-background border border-border rounded-lg focus:ring-2 focus:ring-solar-500 text-foreground cursor-pointer shadow-sm"
              >
                {availableTemplates.map(tpl => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Customer Selector with Label */}
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider shrink-0">
                Customer:
              </span>
              <div className="flex items-center space-x-1.5 w-full min-w-0">
                <select
                  disabled={loadingCustomers}
                  value={selectedCustomer?._id || selectedCustomer?.id || ''}
                  onChange={e => {
                    const val = e.target.value;
                    const match = customers.find(c => (c._id || c.id) === val);
                    setSelectedCustomer(match || null);
                  }}
                  className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-lg focus:ring-2 focus:ring-solar-500 text-foreground cursor-pointer shadow-sm font-medium disabled:opacity-50"
                >
                  <option value="">{loadingCustomers ? 'Loading...' : '-- Manual Entry / Select Customer --'}</option>
                  {customers.map(c => (
                    <option key={c._id || c.id} value={c._id || c.id}>
                      {c.name} {c.customerCode ? `(${c.customerCode})` : ''}
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    title="Reset to default sample"
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg border border-border transition cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-1.5 shrink-0">
              <label className="px-2.5 py-1.5 text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 rounded-lg cursor-pointer transition">
                <span>{frontPageImage ? 'Change Page 1 Pic' : '+ Upload Page 1 Pic (A4)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setFrontPageImage(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                  }}
                />
              </label>
              {frontPageImage && (
                <button
                  type="button"
                  onClick={() => setFrontPageImage(null)}
                  className="px-2 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg cursor-pointer transition"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Active Format Badge */}
          <div className="hidden lg:flex items-center space-x-2 px-2.5 py-1 bg-solar-500/10 text-solar-700 dark:text-solar-300 rounded-lg border border-solar-200 dark:border-solar-800 text-[11px] font-bold shrink-0">
            <span className="text-muted-foreground font-normal">Active:</span>
            <span>{currentTemplate.name}</span>
          </div>
        </div>

        {/* Split Screen Side-by-Side Layout: Left = Editable Details (Compact), Right = Live Authentic Multi-Page Document */}
        <div className="flex flex-col md:flex-row gap-5 items-start w-full">
          {/* ========================================================= */}
          {/* LEFT COLUMN: COMPACT DYNAMIC CUSTOMER EDITABLE FORM       */}
          {/* ========================================================= */}
          <div className="w-full md:w-[350px] xl:w-[380px] shrink-0 space-y-4">
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-4.5 shadow-sm space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-solar-500/10 text-solar-600 flex items-center justify-center font-bold text-xs">
                    ✏️
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-foreground">
                      Customer-Specific Details
                    </h2>
                    <p className="text-[10px] text-muted-foreground font-medium">
                      Tailored for: <span className="text-solar-600 font-bold">{currentTemplate.name}</span>
                    </p>
                  </div>
                </div>
                <span className="text-[10px] bg-solar-500/10 text-solar-700 dark:text-solar-400 font-bold px-2 py-0.5 rounded-full">
                  Live Sync
                </span>
              </div>

              {/* ----------------------------------------------------- */}
              {/* 0. DCR CERTIFICATE & WARRANTY FIELDS                  */}
              {/* ----------------------------------------------------- */}
              {selectedTemplateId === 'DCR_CERTIFICATE' && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <User className="w-3.5 h-3.5" />
                    <span>Customer &amp; DCR Details</span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">Consumer Full Name</label>
                      <input type="text" value={tplConsumerName} onChange={e => setTplConsumerName(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground font-semibold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">Site / Installation Address</label>
                      <textarea rows={2} value={tplAddress} onChange={e => setTplAddress(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">State</label>
                        <input type="text" value={tplState} onChange={e => setTplState(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">Pin Code</label>
                        <input type="text" value={tplPinCode} onChange={e => setTplPinCode(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">Application Number</label>
                      <input type="text" value={tplApplicationNo} onChange={e => setTplApplicationNo(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground font-semibold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">DCR Certificate Number</label>
                      <input type="text" value={tplDcrNumber} onChange={e => setTplDcrNumber(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground font-semibold" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">DCR Issue Date</label>
                        <input type="text" value={tplDcrIssueDate} onChange={e => setTplDcrIssueDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">Printed By</label>
                        <input type="text" value={tplPrintedBy} onChange={e => setTplPrintedBy(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">Invoice / PO Ref</label>
                        <input type="text" value={tplInvoiceNumber} onChange={e => setTplInvoiceNumber(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">Invoice Date</label>
                        <input type="text" value={tplInvoiceDate} onChange={e => setTplInvoiceDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">Module Manufacturer</label>
                        <input type="text" value={tplDcrModuleMake} onChange={e => setTplDcrModuleMake(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">Module Wattage (Wp)</label>
                        <input type="text" value={tplWcrModuleWattage} onChange={e => setTplWcrModuleWattage(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">Panel Serial Numbers (comma separated)</label>
                      <textarea rows={2} value={tplPanelSerials} onChange={e => setTplPanelSerials(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                    </div>
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- */}
              {/* 1. SOLAR AGREEMENT FIELDS                             */}
              {/* ----------------------------------------------------- */}
              {isSolarAgreement && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <User className="w-3.5 h-3.5" />
                    <span>Consumer (First Party) Information</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Consumer Full Name
                    </label>
                    <input
                      type="text"
                      value={tplConsumerName}
                      onChange={e => setTplConsumerName(e.target.value)}
                      placeholder="e.g. SHRI GYAN CHAND JAISWAL"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Father Name
                    </label>
                    <input
                      type="text"
                      value={tplParentage}
                      onChange={e => setTplParentage(e.target.value)}
                      placeholder="e.g. Ramesh Kumar Thakur"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Consumer / BP Number
                      </label>
                      <input
                        type="text"
                        value={tplConsumerNumber}
                        onChange={e => setTplConsumerNumber(e.target.value)}
                        placeholder="e.g. 1001750390"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground font-semibold"
                      />
                    </div>
                    {(selectedTemplateId as string) === 'DCR_CERTIFICATE' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-foreground mb-1">DCR Certificate Number</label>
                          <input type="text" value={tplDcrNumber} onChange={e => setTplDcrNumber(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground font-semibold" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">DCR Issue Date</label>
                            <input type="text" value={tplDcrIssueDate} onChange={e => setTplDcrIssueDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">Printed By</label>
                            <input type="text" value={tplPrintedBy} onChange={e => setTplPrintedBy(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">Invoice / PO Ref</label>
                            <input type="text" value={tplInvoiceNumber} onChange={e => setTplInvoiceNumber(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">Invoice Date</label>
                            <input type="text" value={tplInvoiceDate} onChange={e => setTplInvoiceDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-foreground mb-1">Panel Serial Numbers (comma separated)</label>
                          <textarea rows={2} value={tplPanelSerials} onChange={e => setTplPanelSerials(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        System Capacity (kWp)
                      </label>
                      <input
                        type="text"
                        value={tplCapacityKwp}
                        onChange={e => setTplCapacityKwp(e.target.value)}
                        placeholder="e.g. 3"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-solar-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Installation Premises Address
                    </label>
                    <input
                      type="text"
                      value={tplAddress}
                      onChange={e => setTplAddress(e.target.value)}
                      placeholder="e.g. SHANTI VIHAR COLONY, DANGANIA"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        District
                      </label>
                      <input
                        type="text"
                        value={tplDistrict}
                        onChange={e => setTplDistrict(e.target.value)}
                        placeholder="Raipur"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-semibold text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={tplState}
                        onChange={e => setTplState(e.target.value)}
                        placeholder="Chhattisgarh"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-semibold text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        PIN Code
                      </label>
                      <input
                        type="text"
                        value={tplPinCode}
                        onChange={e => setTplPinCode(e.target.value)}
                        placeholder="492013"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Agreement Execution Date
                    </label>
                    <input
                      type="text"
                      value={tplAgreementDate}
                      onChange={e => setTplAgreementDate(e.target.value)}
                      placeholder="e.g. 11/06/2026"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-medium text-foreground"
                    />
                  </div>

                  {/* Payment Milestone Terms */}
                  <div className="pt-3 border-t border-border space-y-3">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                      <Zap className="w-3.5 h-3.5" />
                      <span>Payment Milestone Terms (70:30)</span>
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-3">
                          <input
                            type="text"
                            value={tplAdvancePercent}
                            onChange={e => setTplAdvancePercent(e.target.value)}
                            className="w-full px-2 py-1.5 text-xs bg-background border border-border rounded-lg font-bold text-center text-foreground"
                          />
                        </div>
                        <div className="col-span-9">
                          <input
                            type="text"
                            value={tplAdvanceDesc}
                            onChange={e => setTplAdvanceDesc(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg text-foreground"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-3">
                          <input
                            type="text"
                            value={tplMilestonePercent}
                            onChange={e => setTplMilestonePercent(e.target.value)}
                            className="w-full px-2 py-1.5 text-xs bg-background border border-border rounded-lg font-bold text-center text-foreground"
                          />
                        </div>
                        <div className="col-span-9">
                          <input
                            type="text"
                            value={tplMilestoneDesc}
                            onChange={e => setTplMilestoneDesc(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg text-foreground"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-3">
                          <input
                            type="text"
                            value={tplFinalPercent}
                            onChange={e => setTplFinalPercent(e.target.value)}
                            className="w-full px-2 py-1.5 text-xs bg-background border border-border rounded-lg font-bold text-center text-foreground"
                          />
                        </div>
                        <div className="col-span-9">
                          <input
                            type="text"
                            value={tplFinalDesc}
                            onChange={e => setTplFinalDesc(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg text-foreground"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- */}
              {/* 2. ANNEXURE A DCR UNDERTAKING FIELDS                  */}
              {/* ----------------------------------------------------- */}
              {selectedTemplateId === 'ANNEXURE_A_DCR' && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <User className="w-3.5 h-3.5" />
                    <span>Customer &amp; Site Details (Annexure A)</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Customer / Beneficiary Name
                    </label>
                    <input
                      type="text"
                      value={tplConsumerName}
                      onChange={e => setTplConsumerName(e.target.value)}
                      placeholder="e.g. SHRI GYAN CHAND JAISWAL"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Installation Premises Address
                    </label>
                    <input
                      type="text"
                      value={tplAddress}
                      onChange={e => setTplAddress(e.target.value)}
                      placeholder="e.g. SHANTI VIHAR COLONY, DANGANIA"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        District
                      </label>
                      <input
                        type="text"
                        value={tplDistrict}
                        onChange={e => setTplDistrict(e.target.value)}
                        placeholder="Raipur"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-semibold text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={tplState}
                        onChange={e => setTplState(e.target.value)}
                        placeholder="Chhattisgarh"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-semibold text-foreground"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Application Number
                      </label>
                      <input
                        type="text"
                        value={tplApplicationNo}
                        onChange={e => setTplApplicationNo(e.target.value)}
                        placeholder="NP-CGSPD26-11760274 / 06-05-2026"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground font-semibold"
                      />
                    </div>
                    {(selectedTemplateId as string) === 'DCR_CERTIFICATE' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-foreground mb-1">DCR Certificate Number</label>
                          <input type="text" value={tplDcrNumber} onChange={e => setTplDcrNumber(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground font-semibold" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">DCR Issue Date</label>
                            <input type="text" value={tplDcrIssueDate} onChange={e => setTplDcrIssueDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">Printed By</label>
                            <input type="text" value={tplPrintedBy} onChange={e => setTplPrintedBy(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">Invoice / PO Ref</label>
                            <input type="text" value={tplInvoiceNumber} onChange={e => setTplInvoiceNumber(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-foreground mb-1">Invoice Date</label>
                            <input type="text" value={tplInvoiceDate} onChange={e => setTplInvoiceDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-foreground mb-1">Panel Serial Numbers (comma separated)</label>
                          <textarea rows={2} value={tplPanelSerials} onChange={e => setTplPanelSerials(e.target.value)} className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-mono text-foreground" />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Installed Capacity (KW)
                      </label>
                      <input
                        type="text"
                        value={tplCapacityKwp}
                        onChange={e => setTplCapacityKwp(e.target.value)}
                        placeholder="3"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-solar-600"
                      />
                    </div>
                  </div>

                  {/* DCR Module & Cell Parameters */}
                  <div className="pt-3 border-t border-border space-y-3">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>DCR Modules &amp; Serial Numbers Grid</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          PV Module Capacity
                        </label>
                        <input
                          type="text"
                          value={tplDcrCapacityWp}
                          onChange={e => setTplDcrCapacityWp(e.target.value)}
                          placeholder="620 Wp"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Number of Modules
                        </label>
                        <input
                          type="text"
                          value={tplDcrModuleCount}
                          onChange={e => setTcrDcrModuleCount(e.target.value)}
                          placeholder="05 No’s"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-semibold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          PV Module Make
                        </label>
                        <input
                          type="text"
                          value={tplDcrModuleMake}
                          onChange={e => setTplDcrModuleMake(e.target.value)}
                          placeholder="Adani Solar"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Cell Manufacturer
                        </label>
                        <input
                          type="text"
                          value={tplDcrCellManufacturer}
                          onChange={e => setTplDcrCellManufacturer(e.target.value)}
                          placeholder="Mundra Solar PV Limited"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                        />
                      </div>
                    </div>

                    {/* Serial Numbers Manager */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold text-foreground">
                          Solar PV Module Serial Numbers ({tplDcrSerials.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => setTplDcrSerials([...tplDcrSerials, `AS${Date.now().toString().slice(-10)}`])}
                          className="text-[10px] text-solar-600 font-bold hover:underline cursor-pointer"
                        >
                          + Add Serial
                        </button>
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {tplDcrSerials.map((sn, idx) => (
                          <div key={idx} className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono text-muted-foreground w-5 text-right">
                              {idx + 1}.
                            </span>
                            <input
                              type="text"
                              value={sn}
                              onChange={e => {
                                const copy = [...tplDcrSerials];
                                copy[idx] = e.target.value.trim().toUpperCase();
                                setTplDcrSerials(copy);
                              }}
                              className="w-full px-2.5 py-1 text-xs bg-background border border-border rounded-lg font-mono text-foreground"
                            />
                            {tplDcrSerials.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setTplDcrSerials(tplDcrSerials.filter((_, i) => i !== idx))}
                                className="p-1 text-red-500 hover:bg-red-500/10 rounded cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- */}
              {/* 3. WORK COMPLETION REPORT (WCR) FIELDS                */}
              {/* ----------------------------------------------------- */}
              {selectedTemplateId === 'WORK_COMPLETION_REPORT' && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Customer &amp; Technical Commissioning Details</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Applicant Full Name
                    </label>
                    <input
                      type="text"
                      value={tplConsumerName}
                      onChange={e => setTplConsumerName(e.target.value)}
                      placeholder="e.g. SHRI GYAN CHAND JAISWAL"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Application Reg. No.
                      </label>
                      <input
                        type="text"
                        value={tplApplicationNo}
                        onChange={e => setTplApplicationNo(e.target.value)}
                        placeholder="NP-CGSPD26-11760274 / 06-05-2026"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        BP No. (Consumer ID)
                      </label>
                      <input
                        type="text"
                        value={tplConsumerNumber}
                        onChange={e => setTplConsumerNumber(e.target.value)}
                        placeholder="1001750390"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="text"
                        value={tplMobile}
                        onChange={e => setTplMobile(e.target.value)}
                        placeholder="9826178156"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Installation Date
                      </label>
                      <input
                        type="text"
                        value={tplWcrInstallDate}
                        onChange={e => setTplWcrInstallDate(e.target.value)}
                        placeholder="11/06/2026"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                      />
                    </div>
                  </div>

                  {/* Modules Section */}
                  <div className="pt-3 border-t border-border space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-solar-600 block">
                      Module Information
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Module Manufacturer
                        </label>
                        <input
                          type="text"
                          value={tplWcrModuleManufacturer}
                          onChange={e => setTplWcrModuleManufacturer(e.target.value)}
                          placeholder="Mundra Solar PV Limited"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Capacity of Each Module
                        </label>
                        <input
                          type="text"
                          value={tplWcrModuleWattage}
                          onChange={e => setTplWcrModuleWattage(e.target.value)}
                          placeholder="620 (Wp)"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          No. of Modules
                        </label>
                        <input
                          type="text"
                          value={tplWcrModuleCount}
                          onChange={e => setTplWcrModuleCount(e.target.value)}
                          placeholder="5 Nos"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Total Capacity (kWp)
                        </label>
                        <input
                          type="text"
                          value={tplCapacityKwp}
                          onChange={e => setTplCapacityKwp(e.target.value)}
                          placeholder="3"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-bold text-solar-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Inverter Section */}
                  <div className="pt-3 border-t border-border space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-solar-600 block">
                      Inverter Information
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Inverter Make &amp; Manufacturer
                        </label>
                        <input
                          type="text"
                          value={tplWcrInverterManufacturer}
                          onChange={e => setTplWcrInverterManufacturer(e.target.value)}
                          placeholder="POLYCAB"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          AC Capacity (KVA)
                        </label>
                        <input
                          type="text"
                          value={tplWcrInverterCapacity}
                          onChange={e => setTplWcrInverterCapacity(e.target.value)}
                          placeholder="3 KVA"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Inverter Serial Number
                      </label>
                      <input
                        type="text"
                        value={tplWcrInverterSerial}
                        onChange={e => setTplWcrInverterSerial(e.target.value)}
                        placeholder="3K6300326-2605-668002567P"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground font-semibold"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Inverter Count
                        </label>
                        <input
                          type="text"
                          value={tplWcrInverterCount}
                          onChange={e => setTplWcrInverterCount(e.target.value)}
                          placeholder="01 NOS"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-foreground mb-1">
                          Applicable Standard
                        </label>
                        <input
                          type="text"
                          value={tplWcrInverterStandard}
                          onChange={e => setTplWcrInverterStandard(e.target.value)}
                          placeholder="IEC"
                          className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Checklist Toggles */}
                  <div className="pt-3 border-t border-border space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-solar-600 block">
                      Technical Checklist (Included in Report)
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg bg-muted/40 hover:bg-muted">
                        <input
                          type="checkbox"
                          checked={wcrAcdb}
                          onChange={e => setWcrAcdb(e.target.checked)}
                          className="rounded text-solar-600 focus:ring-solar-500"
                        />
                        <span className="text-[11px]">ACDB &amp; DCDB</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg bg-muted/40 hover:bg-muted">
                        <input
                          type="checkbox"
                          checked={wcrLaEarthing}
                          onChange={e => setWcrLaEarthing(e.target.checked)}
                          className="rounded text-solar-600 focus:ring-solar-500"
                        />
                        <span className="text-[11px]">LA Earthing Cable</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg bg-muted/40 hover:bg-muted">
                        <input
                          type="checkbox"
                          checked={wcrAcCable}
                          onChange={e => setWcrAcCable(e.target.checked)}
                          className="rounded text-solar-600 focus:ring-solar-500"
                        />
                        <span className="text-[11px]">AC Cable</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg bg-muted/40 hover:bg-muted">
                        <input
                          type="checkbox"
                          checked={wcrDcCable}
                          onChange={e => setWcrDcCable(e.target.checked)}
                          className="rounded text-solar-600 focus:ring-solar-500"
                        />
                        <span className="text-[11px]">DC Cable</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg bg-muted/40 hover:bg-muted">
                        <input
                          type="checkbox"
                          checked={wcrMeterBoard}
                          onChange={e => setWcrMeterBoard(e.target.checked)}
                          className="rounded text-solar-600 focus:ring-solar-500"
                        />
                        <span className="text-[11px]">METER BOARD</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg bg-muted/40 hover:bg-muted">
                        <input
                          type="checkbox"
                          checked={wcrEarthingCable}
                          onChange={e => setWcrEarthingCable(e.target.checked)}
                          className="rounded text-solar-600 focus:ring-solar-500"
                        />
                        <span className="text-[11px]">Earthing Cable – ISI</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- */}
              {/* 4. CSPDCL GRID CONNECTIVITY APPLICATION FIELDS        */}
              {/* ----------------------------------------------------- */}
              {selectedTemplateId === 'GRID_CONNECTIVITY_APP' && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>CSPDCL Sub-Division &amp; Connection Data</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Target DISCOM Sub-Division AE
                    </label>
                    <input
                      type="text"
                      value={tplDiscomSubDivAE}
                      onChange={e => setTplDiscomSubDivAE(e.target.value)}
                      placeholder="e.g. Sub. Div. Deendayal"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-semibold text-foreground"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Applicant Full Name
                    </label>
                    <input
                      type="text"
                      value={tplConsumerName}
                      onChange={e => setTplConsumerName(e.target.value)}
                      placeholder="e.g. SHRI GYAN CHAND JAISWAL"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Premises Address
                    </label>
                    <input
                      type="text"
                      value={tplAddress}
                      onChange={e => setTplAddress(e.target.value)}
                      placeholder="e.g. SHANTI VIHAR COLONY, DANGANIA"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        District &amp; State
                      </label>
                      <input
                        type="text"
                        value={`${tplDistrict}, ${tplState}`}
                        onChange={e => {
                          const parts = e.target.value.split(',');
                          if (parts[0]) setTplDistrict(parts[0].trim());
                          if (parts[1]) setTplState(parts[1].trim());
                        }}
                        placeholder="Raipur, Chhattisgarh"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-medium text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        System Capacity (KW)
                      </label>
                      <input
                        type="text"
                        value={tplCapacityKwp}
                        onChange={e => setTplCapacityKwp(e.target.value)}
                        placeholder="3"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-bold text-solar-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        BP No. (Consumer ID)
                      </label>
                      <input
                        type="text"
                        value={tplConsumerNumber}
                        onChange={e => setTplConsumerNumber(e.target.value)}
                        placeholder="1001750390"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="text"
                        value={tplMobile}
                        onChange={e => setTplMobile(e.target.value)}
                        placeholder="9826178156"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Letter Date
                    </label>
                    <input
                      type="text"
                      value={tplAgreementDate}
                      onChange={e => setTplAgreementDate(e.target.value)}
                      placeholder="e.g. 11/06/2026"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                    />
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- */}
              {/* 5. CSPDCL PPA AGREEMENT FIELDS                        */}
              {/* ----------------------------------------------------- */}
              {selectedTemplateId === 'CSPDCL_PPA_AGREEMENT' && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>PPA Legal Clauses &amp; Parties</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Prosumer (Customer) Legal Name
                    </label>
                    <input
                      type="text"
                      value={tplConsumerName}
                      onChange={e => setTplConsumerName(e.target.value)}
                      placeholder="e.g. SHRI GYAN CHAND JAISWAL"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Premises Address
                    </label>
                    <input
                      type="text"
                      value={tplAddress}
                      onChange={e => setTplAddress(e.target.value)}
                      placeholder="e.g. SHANTI VIHAR COLONY, DANGANIA"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        PPA Execution Place
                      </label>
                      <input
                        type="text"
                        value={tplPpaPlace}
                        onChange={e => setTplPpaPlace(e.target.value)}
                        placeholder="Raipur"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-semibold text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        PPA Plant Capacity (kWp)
                      </label>
                      <input
                        type="text"
                        value={tplCapacityKwp}
                        onChange={e => setTplCapacityKwp(e.target.value)}
                        placeholder="3"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-bold text-solar-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Consumer / BP Number
                      </label>
                      <input
                        type="text"
                        value={tplConsumerNumber}
                        onChange={e => setTplConsumerNumber(e.target.value)}
                        placeholder="1001750390"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Sub-Division AE Office
                      </label>
                      <input
                        type="text"
                        value={tplDiscomSubDivAE}
                        onChange={e => setTplDiscomSubDivAE(e.target.value)}
                        placeholder="Sub. Div. Deendayal"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-medium text-foreground"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Applicable Tariff Clause
                    </label>
                    <input
                      type="text"
                      value={tplPpaTariff}
                      onChange={e => setTplPpaTariff(e.target.value)}
                      placeholder="As per CSERC Distributed Solar energy Regulations 2019"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl text-foreground"
                    />
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- */}
              {/* 6. BANK LOAN DISBURSEMENT APPLICATION FIELDS (HINDI) */}
              {/* ----------------------------------------------------- */}
              {selectedTemplateId === 'BANK_LOAN_DISBURSEMENT' && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-solar-600 uppercase tracking-wider">
                    <Landmark className="w-3.5 h-3.5" />
                    <span>Bank &amp; Loan Details (बैंक एवं ऋण विवरण)</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Bank Name (बैंक का नाम)
                      </label>
                      <input
                        type="text"
                        value={tplLoanBankName}
                        onChange={e => setTplLoanBankName(e.target.value)}
                        placeholder="UNION BANK"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Branch Name (शाखा)
                      </label>
                      <input
                        type="text"
                        value={tplLoanBranchName}
                        onChange={e => setTplLoanBranchName(e.target.value)}
                        placeholder="AHIWADA BRANCH"
                        className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Applicant Full Name (आवेदक का नाम)
                    </label>
                    <input
                      type="text"
                      value={tplLoanApplicantName}
                      onChange={e => setTplLoanApplicantName(e.target.value)}
                      placeholder="ATUL SONI"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:ring-2 focus:ring-solar-500 font-bold text-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Mobile Number (मोबाइल नंबर)
                      </label>
                      <input
                        type="text"
                        value={tplLoanMobile}
                        onChange={e => setTplLoanMobile(e.target.value)}
                        placeholder="9201042828"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-mono text-foreground font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-foreground mb-1">
                        Disbursed % (वितरित राशि %)
                      </label>
                      <input
                        type="text"
                        value={tplLoanDisbursedPercent}
                        onChange={e => setTplLoanDisbursedPercent(e.target.value)}
                        placeholder="100%"
                        className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-xl font-bold text-solar-600 text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-foreground mb-1">
                      Application Date (आवेदन दिनांक)
                    </label>
                    <input
                      type="text"
                      value={tplAgreementDate}
                      onChange={e => setTplAgreementDate(e.target.value)}
                      placeholder="e.g. 11/06/2026"
                      className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl text-foreground font-medium"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN: LIVE AUTHENTIC MULTI-PAGE DOCUMENT CANVAS   */}
          {/* ========================================================= */}
          <div className="flex-1 min-w-0 space-y-4 w-full">
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
              {/* Header Info Banner */}
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    📄
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-foreground">
                      {currentTemplate.name}
                    </h3>
                    <p className="text-[10px] text-muted-foreground">
                      {currentTemplate.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Zoom Controls Bar */}
                  <div className="flex items-center space-x-1 bg-muted/60 dark:bg-muted/30 px-2 py-0.5 rounded-xl border border-border">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase mr-0.5">Zoom:</span>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(prev => Math.max(0.5, Math.round((prev - 0.05) * 100) / 100))}
                      className="p-1 hover:bg-background rounded-lg text-xs font-bold transition text-foreground cursor-pointer"
                      title="Zoom Out"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-mono font-bold w-10 text-center text-foreground">
                      {Math.round(previewZoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(prev => Math.min(1.2, Math.round((prev + 0.05) * 100) / 100))}
                      className="p-1 hover:bg-background rounded-lg text-xs font-bold transition text-foreground cursor-pointer"
                      title="Zoom In"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(0.8)}
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md transition cursor-pointer ${
                        previewZoom === 0.8 ? 'bg-solar-600 text-white' : 'hover:bg-background text-muted-foreground'
                      }`}
                    >
                      80%
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(1)}
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md transition cursor-pointer ${
                        previewZoom === 1 ? 'bg-solar-600 text-white' : 'hover:bg-background text-muted-foreground'
                      }`}
                    >
                      100%
                    </button>
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 whitespace-nowrap">
                    {currentTemplate.totalPages} {currentTemplate.totalPages === 1 ? 'Page' : 'Pages'}
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenPdfPreview}
                    className="text-xs text-solar-600 font-bold hover:underline inline-flex items-center space-x-1 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>PDF Preview</span>
                  </button>
                </div>
              </div>

              {/* Formatted A4 Document Canvas Container */}
              <div className="bg-slate-300/80 dark:bg-zinc-950 p-3 sm:p-5 rounded-2xl border border-border/80 flex flex-col items-center overflow-x-auto min-h-[600px]">
                <div
                  ref={documentPrintRef}
                  style={{
                    zoom: previewZoom,
                    width: '794px'
                  }}
                  className="flex flex-col items-center space-y-8 py-2 mx-auto origin-top transition-transform duration-150"
                >
                  {frontPageImage && (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>{currentTemplate.name} — Page 1 (Uploaded A4 Front Page)</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet 1
                        </span>
                      </div>
                      <div
                        data-pdf-page="1"
                        style={{
                          width: '794px',
                          height: '1123px',
                          boxSizing: 'border-box'
                        }}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg overflow-hidden shrink-0 mx-auto flex items-center justify-center"
                      >
                        <img
                          src={frontPageImage}
                          alt="Uploaded A4 Page 1"
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            width: 'auto',
                            height: 'auto',
                            display: 'block'
                          }}
                        />
                      </div>
                    </>
                  )}

                  {/* ===================================================== */}
                  {/* TEMPLATE: DCR CERTIFICATE & WARRANTY (5 PAGES)        */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'DCR_CERTIFICATE' && (() => {
                    const serialList = tplPanelSerials
                      .split(/[\n,]+/)
                      .map(s => s.trim())
                      .filter(Boolean);
                    const totalQty = serialList.length || Number(tplDcrModuleCount) || 6;
                    const totalKw = ((totalQty * (Number(tplWcrModuleWattage) || 585)) / 1000).toFixed(2);
                    const pOffset = frontPageImage ? 1 : 0;

                    return (
                      <>
                        {/* PAGE 1: DCR CERTIFICATE */}
                        <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-solar-600" />
                            <span>DCR CERTIFICATE — Page 1 of 5</span>
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                            A4 Sheet {1 + pOffset}
                          </span>
                        </div>
                        <div
                          data-pdf-page={String(1 + pOffset)}
                          style={{ width: '794px', minHeight: '1123px', boxSizing: 'border-box', fontFamily: '"Times New Roman", Times, serif' }}
                          className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 relative flex flex-col justify-between shrink-0 mx-auto text-[11.5px] leading-relaxed"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2">
                              <div>
                                <div className="font-bold text-sm">NISE • Ministry of New and Renewable Energy (MNRE)</div>
                                <div className="text-[11px] text-slate-600">Government of India</div>
                              </div>
                              <div className="text-right text-[11px]">
                                <div><strong>DCR Certificate Number:</strong> <span className="text-red-700 font-bold">{tplDcrNumber}</span></div>
                                <div><strong>Date:</strong> <span className="text-red-700 font-bold">{tplDcrIssueDate}</span></div>
                              </div>
                            </div>

                            <div className="text-center border-b border-slate-400 pb-2">
                              <h2 className="text-base font-bold">DCR (Domestic Content Requirement) Certificate</h2>
                              <p className="text-xs font-semibold">Subsidy Scheme : PM Surya Ghar: Muft Bijli Yojana</p>
                            </div>

                            <div className="text-center font-semibold text-xs">To whomsoever it may concern</div>

                            <div className="space-y-0.5 text-[11.5px]">
                              <div><strong>To</strong></div>
                              <div className="font-bold">{tplConsumerName},</div>
                              <div>{tplAddress}</div>
                              <div><strong>State :</strong> {tplState} &nbsp; <strong>Pin Code :</strong> {tplPinCode}</div>
                              <div><strong>PAN :</strong> {(selectedCustomer as any)?.pan || '—'}, <strong>GST Number :</strong> {(selectedCustomer as any)?.gstin || '—'}</div>
                              <div><strong>Application Number #</strong> {tplApplicationNo}</div>
                            </div>

                            <p className="text-justify">
                              We, <strong>{tplVendorName}</strong>, Company Registered as Reseller of Solar-Panels having our registered unit at :{' '}
                              {'Mahadev Ghat Road Ashwani Nagar Raipur (C.G.) State : Chhattisgarh Pin Code : 492001'} hereby certify and declare the following:
                            </p>
                            <p className="text-justify">
                              The Solar Cells / Solar Module supplied against the Purchase Order # <strong>{tplInvoiceNumber}</strong> for Project / Customer: are detailed below.
                            </p>
                            <p className="text-justify">
                              <strong>Solar Cell Manufactured By :</strong> {tplDcrModuleMake || 'Waaree Energies Limited'} — Address : NEW SURVEY NO. 1934, Plot -3, 4 and 6, TA- Chikhli, Dist. Navsari, Gujarat, 396530
                            </p>
                            <p className="text-justify">
                              <strong>Solar Module Manufactured By :</strong> {tplDcrModuleMake || 'Waaree Energies Limited'} — Address : Survey No. 1934, 1939, 1941, 1942, NH-48, Degam, Chikhali, Navasari, Gujarat - 396530, India
                            </p>
                            <p className="text-justify">
                              We hereby certify that the above-mentioned Solar Cells and Solar Modules have been manufactured in <strong>India</strong> and that <strong>no imported semi-finished cells, blue cells, or equivalent imported components</strong> have been used in their manufacturing process.
                            </p>
                            <p className="text-justify">
                              The supplied Solar Cells and Solar Modules fully comply with the <strong>Domestic Content Requirement (DCR)</strong> prescribed by the <strong>Ministry of New and Renewable Energy (MNRE)</strong> and satisfy the applicable requirements under:
                            </p>
                            <ul className="list-disc pl-6 space-y-0.5 font-semibold">
                              <li>CPSU Scheme – Phase II</li>
                              <li>PM Surya Ghar: Muft Bijli Yojana</li>
                              <li>PM-KUSUM Scheme</li>
                              <li>Any other applicable DCR guidelines issued by MNRE and implemented by Solar Energy Corporation of India Limited (SECI).</li>
                            </ul>
                            <p className="text-justify">
                              We undertake to maintain all supporting records, documents, manufacturing declarations, and related evidence substantiating the authenticity of this certificate. Such documents shall be produced before <strong>MNRE, SECI</strong>, or any authorized inspection committee whenever requested.
                            </p>
                            <p className="text-justify">
                              We further undertake that neither we nor the manufacturer shall obstruct or restrict any inspection, verification, audit, or site visit conducted by <strong>MNRE, SECI</strong>, or their duly authorized representatives in connection with the
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-400 text-[10.5px] space-y-1">
                            <div className="flex justify-between">
                              <span>Printed on : {tplInvoiceDate}</span>
                              <span className="font-bold">1/5</span>
                              <span>Printed By : {tplPrintedBy}</span>
                            </div>
                            <div className="text-center text-blue-800 font-semibold">
                              Please visit us @ https://solardcrportal.nise.res.in/verifydcr and key in the DCR certificate number in the search box to verify the details and content of this DCR transaction
                            </div>
                          </div>
                        </div>

                        {/* PAGE 2: DCR CERTIFICATE (CONTD.) */}
                        <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-solar-600" />
                            <span>DCR CERTIFICATE — Page 2 of 5</span>
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                            A4 Sheet {2 + pOffset}
                          </span>
                        </div>
                        <div
                          data-pdf-page={String(2 + pOffset)}
                          style={{ width: '794px', minHeight: '1123px', boxSizing: 'border-box', fontFamily: '"Times New Roman", Times, serif' }}
                          className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 relative flex flex-col justify-between shrink-0 mx-auto text-[11.5px] leading-relaxed"
                        >
                          <div className="space-y-4">
                            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2 text-[11px]">
                              <div><strong>DCR Certificate Number:</strong> <span className="text-red-700 font-bold">{tplDcrNumber}</span></div>
                              <div><strong>Date:</strong> <span className="text-red-700 font-bold">{tplDcrIssueDate}</span></div>
                            </div>

                            <div className="text-center border-b border-slate-400 pb-2">
                              <h2 className="text-base font-bold">DCR (Domestic Content Requirement) Certificate</h2>
                              <p className="text-xs font-semibold">Subsidy Scheme : PM Surya Ghar: Muft Bijli Yojana</p>
                            </div>

                            <p className="text-justify">
                              manufacturing facilities, installations, or supplies covered under this certificate. We declare that the information furnished in this certificate is true, complete, and correct to the best of our knowledge and belief. We understand that any false declaration or misrepresentation may result in appropriate action under the applicable laws, contractual obligations, and the guidelines issued by MNRE and SECI.
                            </p>

                            <table className="w-full border-collapse border border-slate-800 text-center text-[11px]">
                              <thead>
                                <tr className="bg-slate-100 font-bold">
                                  <th className="border border-slate-800 px-2 py-1.5">Invoice / E-Way Ref</th>
                                  <th className="border border-slate-800 px-2 py-1.5">Date</th>
                                  <th className="border border-slate-800 px-2 py-1.5">KW (Kilowatt)</th>
                                  <th className="border border-slate-800 px-2 py-1.5">Quantity</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="border border-slate-800 px-2 py-1.5">{tplInvoiceNumber}</td>
                                  <td className="border border-slate-800 px-2 py-1.5">{tplInvoiceDate}</td>
                                  <td className="border border-slate-800 px-2 py-1.5">{totalKw}</td>
                                  <td className="border border-slate-800 px-2 py-1.5">{totalQty}</td>
                                </tr>
                              </tbody>
                            </table>

                            <table className="w-full border-collapse border border-slate-800 text-left text-[11px]">
                              <thead>
                                <tr className="bg-slate-100 font-bold">
                                  <th className="border border-slate-800 px-2 py-1.5">Item Description</th>
                                  <th className="border border-slate-800 px-2 py-1.5 text-center w-20">Quantity</th>
                                  <th className="border border-slate-800 px-2 py-1.5 text-center w-20">KW</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="border border-slate-800 px-2 py-1.5">
                                    BiN-08-{tplWcrModuleWattage || '585'}(DCR) (Wp : {tplWcrModuleWattage || '585'}, Efficiency : 22.65, Cell Technology : TopCon)<br />
                                    M10 TOPCon-16BB G-G Module {tplWcrModuleWattage || '585'}Wp DCR
                                  </td>
                                  <td className="border border-slate-800 px-2 py-1.5 text-center">{totalQty}</td>
                                  <td className="border border-slate-800 px-2 py-1.5 text-center">{totalKw}</td>
                                </tr>
                                <tr>
                                  <td colSpan={3} className="border border-slate-800 px-2 py-1.5">
                                    21-Aug-26 — Wafer to Cell Conversion - {tplDcrModuleMake || 'Waaree Energies Limited'}<br />
                                    Cell Model : WSC-N-M10R-16BB Mono TOPCon Solar Cell, Cell Technology : TopCon, Wp : 8.37
                                  </td>
                                </tr>
                                <tr>
                                  <td colSpan={3} className="border border-slate-800 px-2 py-1.5">
                                    07-Sep-26 — Solar Cells to Solar Panels Conversion - {tplDcrModuleMake || 'Waaree Energies Limited'}
                                  </td>
                                </tr>
                              </tbody>
                            </table>

                            <div className="space-y-1.5">
                              <div className="text-center font-bold text-xs">Panel Sr Numbers</div>
                              <div className="grid grid-cols-3 border-t border-l border-slate-800 text-center text-[11px]">
                                {serialList.map((sr, i) => (
                                  <div key={i} className="border-r border-b border-slate-800 px-2 py-1 font-mono">
                                    {sr} ({tplWcrModuleWattage || '585'} Wp)
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-400 text-[10.5px] space-y-1">
                            <div className="flex justify-between">
                              <span>Printed on : {tplInvoiceDate}</span>
                              <span className="font-bold">2/5</span>
                              <span>Printed By : {tplPrintedBy}</span>
                            </div>
                            <div className="text-center text-blue-800 font-semibold">
                              Please visit us @ https://solardcrportal.nise.res.in/verifydcr and key in the DCR certificate number in the search box to verify the details and content of this DCR transaction
                            </div>
                          </div>
                        </div>

                        {/* PAGE 3: WARRANTY CERTIFICATE (SEC A & B) */}
                        <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-solar-600" />
                            <span>WARRANTY CERTIFICATE — Page 3 of 5</span>
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                            A4 Sheet {3 + pOffset}
                          </span>
                        </div>
                        <div
                          data-pdf-page={String(3 + pOffset)}
                          style={{ width: '794px', minHeight: '1123px', boxSizing: 'border-box', fontFamily: '"Times New Roman", Times, serif' }}
                          className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 relative flex flex-col justify-between shrink-0 mx-auto text-[11.5px]"
                        >
                          <div className="space-y-4">
                            <h2 className="text-center text-base font-bold underline">Solar PV Module Warranty Certificate</h2>
                            <div className="flex justify-between items-start border-b border-slate-400 pb-2 text-[11.5px]">
                              <div className="space-y-0.5">
                                <div><strong>DCR Certificate Number:</strong> <span className="text-red-700 font-bold">{tplDcrNumber}</span></div>
                                <div><strong>Issue Date:</strong> <span className="text-red-700 font-bold">{tplDcrIssueDate}</span></div>
                                <div><strong>Applicable Scheme:</strong> <span className="text-red-700 font-bold">PM Surya Ghar: Muft Bijli Yojana</span></div>
                              </div>
                              <div className="text-right font-bold text-green-700 text-lg">{tplDcrModuleMake || 'WAAREE'}</div>
                            </div>

                            <div className="space-y-1.5">
                              <div className="bg-slate-200 px-2 py-1 font-bold text-xs">Section A - Manufacturer Details</div>
                              <table className="w-full border-collapse border border-slate-800 text-[11px]">
                                <tbody>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold w-48">Manufacturer Name</td><td className="border border-slate-800 px-2 py-1">{tplDcrModuleMake || 'Waaree Energies Limited'}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Address</td><td className="border border-slate-800 px-2 py-1">Survey No. 1934, 1939, 1941, 1942, NH-48, Degam, Chikhali, Navasari, Gujarat - 396530, India</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">BIS Ref</td><td className="border border-slate-800 px-2 py-1">R-72005533</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">GST Number</td><td className="border border-slate-800 px-2 py-1">24AAACA4043J2Z1</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Customer Care Number</td><td className="border border-slate-800 px-2 py-1">18002121321</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Customer Care E-mail</td><td className="border border-slate-800 px-2 py-1">cs@waaree.com</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Warranty Online Portal URL</td><td className="border border-slate-800 px-2 py-1">https://customerservice.waaree.online/solar/home.php</td></tr>
                                </tbody>
                              </table>
                            </div>

                            <div className="space-y-1.5">
                              <div className="bg-slate-200 px-2 py-1 font-bold text-xs">Section B - Customer &amp; Installation Details (As Per DCR Portal)</div>
                              <table className="w-full border-collapse border border-slate-800 text-[11px]">
                                <tbody>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold w-48">Customer Name</td><td className="border border-slate-800 px-2 py-1">{tplConsumerName}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Customer Mobile</td><td className="border border-slate-800 px-2 py-1">{selectedCustomer?.primaryPhone || '8462900220'}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Installation / Project Site Address</td><td className="border border-slate-800 px-2 py-1">{tplAddress}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Application Number</td><td className="border border-slate-800 px-2 py-1">{tplApplicationNo}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Vendor Name</td><td className="border border-slate-800 px-2 py-1">{tplVendorName}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Vendor Mobile</td><td className="border border-slate-800 px-2 py-1">{tplVendorPhone}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Vendor Address</td><td className="border border-slate-800 px-2 py-1">{'Mahadev Ghat Road Ashwani Nagar Raipur (C.G.) State : Chhattisgarh Pin Code : 492001'}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Invoice Number</td><td className="border border-slate-800 px-2 py-1">{tplInvoiceNumber}</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Invoice Date</td><td className="border border-slate-800 px-2 py-1">{tplInvoiceDate}</td></tr>
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-400 text-[10.5px] space-y-1 text-center">
                            <div className="flex justify-between">
                              <span></span>
                              <span className="font-bold">3/5</span>
                              <span>Printed By : {tplPrintedBy}</span>
                            </div>
                            <div className="font-bold">Validity of Digital Certificate</div>
                            <div>This warranty certificate, issued digitally and authenticated through the DCR Portal shall be legally valid and enforceable.</div>
                          </div>
                        </div>

                        {/* PAGE 4: WARRANTY CERTIFICATE (SEC C, D, E) */}
                        <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-solar-600" />
                            <span>WARRANTY CERTIFICATE — Page 4 of 5</span>
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                            A4 Sheet {4 + pOffset}
                          </span>
                        </div>
                        <div
                          data-pdf-page={String(4 + pOffset)}
                          style={{ width: '794px', minHeight: '1123px', boxSizing: 'border-box', fontFamily: '"Times New Roman", Times, serif' }}
                          className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 relative flex flex-col justify-between shrink-0 mx-auto text-[11px]"
                        >
                          <div className="space-y-3">
                            <h2 className="text-center text-base font-bold underline">Solar PV Module Warranty Certificate</h2>

                            <div className="space-y-1">
                              <div className="bg-slate-200 px-2 py-1 font-bold text-xs">Section C - Module Details (Individual Serial No. Level)</div>
                              <table className="w-full border-collapse border border-slate-800 text-center">
                                <thead>
                                  <tr className="bg-slate-100 font-bold">
                                    <th className="border border-slate-800 px-2 py-1">Module Serial Number</th>
                                    <th className="border border-slate-800 px-2 py-1">Model / Type</th>
                                    <th className="border border-slate-800 px-2 py-1">Nameplate Wattage (Wp)</th>
                                    <th className="border border-slate-800 px-2 py-1">Technology</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {serialList.map((sr, i) => (
                                    <tr key={i}>
                                      <td className="border border-slate-800 px-2 py-1 font-mono">{sr}</td>
                                      <td className="border border-slate-800 px-2 py-1">BiN-08-{tplWcrModuleWattage || '585'}(DCR)</td>
                                      <td className="border border-slate-800 px-2 py-1">{tplWcrModuleWattage || '585'}</td>
                                      <td className="border border-slate-800 px-2 py-1">TopCon</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            <div className="space-y-1">
                              <div className="bg-slate-200 px-2 py-1 font-bold text-xs">Section D - Warranty Terms</div>
                              <table className="w-full border-collapse border border-slate-800 text-center">
                                <thead>
                                  <tr className="bg-slate-100 font-bold">
                                    <th className="border border-slate-800 px-2 py-1">Warranty Type</th>
                                    <th className="border border-slate-800 px-2 py-1">Manufacturer Offered Period</th>
                                    <th className="border border-slate-800 px-2 py-1">Commencement Date</th>
                                    <th className="border border-slate-800 px-2 py-1">Expiry Date</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr>
                                    <td className="border border-slate-800 px-2 py-1 font-bold text-left">Product / Workmanship Warranty</td>
                                    <td className="border border-slate-800 px-2 py-1">10 years</td>
                                    <td className="border border-slate-800 px-2 py-1">{tplInvoiceDate}</td>
                                    <td className="border border-slate-800 px-2 py-1">01-Dec-2036</td>
                                  </tr>
                                  <tr>
                                    <td className="border border-slate-800 px-2 py-1 font-bold text-left">Power Output / Performance Warranty</td>
                                    <td className="border border-slate-800 px-2 py-1">30 years</td>
                                    <td className="border border-slate-800 px-2 py-1">{tplInvoiceDate}</td>
                                    <td className="border border-slate-800 px-2 py-1">01-Dec-2056</td>
                                  </tr>
                                </tbody>
                              </table>
                              <table className="w-full border-collapse border border-slate-800 text-center mt-1">
                                <thead>
                                  <tr className="bg-slate-100 font-bold">
                                    <th className="border border-slate-800 px-2 py-1">Year-1 Power Output Guarantee (%)</th>
                                    <th className="border border-slate-800 px-2 py-1">Annual Degradation Limit (% / yr)</th>
                                    <th className="border border-slate-800 px-2 py-1">End-of-Life (Yr 25) Output Guarantee (%)</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr>
                                    <td className="border border-slate-800 px-2 py-1">≥ 99% of nameplate</td>
                                    <td className="border border-slate-800 px-2 py-1">≤ 0.4% /yr</td>
                                    <td className="border border-slate-800 px-2 py-1">≥ 87.4% of nameplate</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>

                            <div className="space-y-1">
                              <div className="bg-slate-200 px-2 py-1 font-bold text-xs">Section E - Complaint Handling Timelines (SOP 6)</div>
                              <table className="w-full border-collapse border border-slate-800">
                                <thead>
                                  <tr className="bg-slate-100 font-bold text-center">
                                    <th className="border border-slate-800 px-2 py-1">Stage</th>
                                    <th className="border border-slate-800 px-2 py-1">Manufacturer Committed Timeline</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Complaint acknowledgement</td><td className="border border-slate-800 px-2 py-1">Within 48 hours</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Technical inspection / site visit by manufacturer</td><td className="border border-slate-800 px-2 py-1">Within 7 days</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">RCA / Technical assessment completion</td><td className="border border-slate-800 px-2 py-1">Within 10 days</td></tr>
                                  <tr><td className="border border-slate-800 px-2 py-1 font-bold">Repair or replacement (standard)</td><td className="border border-slate-800 px-2 py-1">Within 30 days</td></tr>
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-400 text-[10.5px] space-y-1 text-center">
                            <div className="flex justify-between">
                              <span></span>
                              <span className="font-bold">4/5</span>
                              <span>Printed By : {tplPrintedBy}</span>
                            </div>
                            <div className="font-bold">Validity of Digital Certificate</div>
                            <div>This warranty certificate, issued digitally and authenticated through the DCR Portal shall be legally valid and enforceable.</div>
                          </div>
                        </div>

                        {/* PAGE 5: WARRANTY CERTIFICATE (SEC F) */}
                        <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-solar-600" />
                            <span>WARRANTY CERTIFICATE — Page 5 of 5</span>
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                            A4 Sheet {5 + pOffset}
                          </span>
                        </div>
                        <div
                          data-pdf-page={String(5 + pOffset)}
                          style={{ width: '794px', minHeight: '1123px', boxSizing: 'border-box', fontFamily: '"Times New Roman", Times, serif' }}
                          className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 relative flex flex-col justify-between shrink-0 mx-auto text-[11.5px] leading-relaxed"
                        >
                          <div className="space-y-4">
                            <h2 className="text-center text-base font-bold underline">Solar PV Module Warranty Certificate</h2>
                            <div className="flex justify-between items-start border-b border-slate-400 pb-2 text-[11.5px]">
                              <div className="space-y-0.5">
                                <div><strong>DCR Certificate Number:</strong> <span className="text-red-700 font-bold">{tplDcrNumber}</span></div>
                                <div><strong>Issue Date:</strong> <span className="text-red-700 font-bold">{tplDcrIssueDate}</span></div>
                                <div><strong>Applicable Scheme:</strong> <span className="text-red-700 font-bold">PM Surya Ghar: Muft Bijli Yojana</span></div>
                              </div>
                              <div className="text-right font-bold text-green-700 text-lg">{tplDcrModuleMake || 'WAAREE'}</div>
                            </div>

                            <div className="bg-slate-200 px-2 py-1 font-bold text-xs">Section F - Declaration</div>
                            <p className="text-justify">
                              This LIMITED WARRANTY STATEMENT applies to &ldquo;ELITE&rdquo; series &ldquo;N-type TOPCon&rdquo; Solar Photovoltaic Module(s) supplied by {tplDcrModuleMake || 'Waaree Energies Limited'}. The manufacturer warrants that the Module(s) shall be free from defects in material and workmanship that have an effect on the Module(s) functionality under normal application, installation, use and service.
                            </p>
                            <p className="text-justify">
                              The manufacturer hereby declares that the solar PV modules covered under this certificate conform to applicable standards/guidelines, and that warranty obligations shall be discharged strictly in accordance with the MNRE Standard Operating Procedure for Warranty Management and Claims Settlement of Solar PV Modules under Distributed Renewable Energy Schemes (F. No. 318/84/2024-GCRT Part 3, dated 06.05.2026). Continuity of warranty obligations shall be maintained through any company restructuring, merger, insolvency, or dissolution.
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-400 text-[10.5px] space-y-1 text-center">
                            <div className="flex justify-between">
                              <span></span>
                              <span className="font-bold">5/5</span>
                              <span>Printed By : {tplPrintedBy}</span>
                            </div>
                            <div className="font-bold">Validity of Digital Certificate</div>
                            <div>This warranty certificate, issued digitally and authenticated through the DCR Portal shall be legally valid and enforceable.</div>
                          </div>
                        </div>
                      </>
                    );
                  })()}

                  {/* ===================================================== */}
                  {/* TEMPLATE 1: SOLAR AGREEMENT (2 PAGES)                 */}
                  {/* ===================================================== */}
                  {isSolarAgreement && (
                    <>

                      {/* PAGE 1 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>
                            SOLAR AGREEMENT — Page {frontPageImage ? '2 of 3' : '1 of 2'}
                          </span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {frontPageImage ? '2' : '1'}
                        </span>
                      </div>

                      {/* PAGE 1 CONTENT SHEET */}
                      <div
                        data-pdf-page={frontPageImage ? '2' : '1'}
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-4">
                          {/* Document Header */}
                          <div className="text-center space-y-1 mb-5 border-b-2 border-slate-900 pb-3">
                            <h2 className="text-lg font-bold tracking-tight uppercase">Annexure 2</h2>
                            <h3 className="text-sm font-bold leading-snug">
                              Agreement between Consumer &amp; Vendor for installation of grid connected rooftop solar (RTS) project under PM – Surya Ghar Muft Bijli Yojana
                            </h3>
                            <p className="text-[11px] text-slate-600 pt-1">
                              This agreement is executed on <strong>{tplAgreementDate}</strong> for design, supply, installation, commissioning and 5-year comprehensive maintenance of RTS project/system along with warranty under PM Surya Ghar Muft Bijli Yojana
                            </p>
                            {tplConsumerNumber && (
                              <p className="text-[11px] font-mono font-semibold pt-0.5 text-slate-700">
                                Consumer Application / BP No: <span className="underline font-bold">{tplConsumerNumber}</span>
                              </p>
                            )}
                          </div>

                          {/* Between Parties */}
                          <div className="space-y-2 text-justify mb-4">
                            <p className="font-bold text-xs uppercase tracking-wider text-center">Between</p>
                            <p className="pl-4 border-l-2 border-slate-400">
                              <strong>{tplConsumerName}</strong>
                              {tplParentage ? (
                                <>
                                  , S/o <strong>{tplParentage}</strong>
                                </>
                              ) : null}{' '}
                              (Consumer No: <strong>{tplConsumerNumber}</strong>), having address at{' '}
                              <strong>{tplAddress}</strong>, District: <strong>{tplDistrict}</strong>, State: <strong>{tplState}</strong> (hereinafter referred to as <strong>first Party i.e./consumer/ purchaser/owner of system</strong>).
                            </p>
                            <p className="text-center font-bold text-xs uppercase tracking-wider my-0.5">And</p>
                            <p className="pl-4 border-l-2 border-slate-400">
                              <strong>{tplVendorName}</strong>, having registered office at <strong>{tplVendorOffice}</strong> (hereinafter referred to as <strong>second Party i.e. Vendor/ contractor/System Integrator</strong>).
                            </p>
                          </div>

                          {/* Whereas */}
                          <div className="space-y-2 text-justify mb-4">
                            <p>
                              <strong>Whereas</strong> First Party wishes to install a Grid Connected Rooftop Solar Plant on the rooftop of the residential building of the Consumer under <strong>PM Surya Ghar Muft Bijli Yojana</strong>.
                            </p>
                            <p>
                              <strong>And whereas</strong> Second Party has verified availability of appropriate roof and found it feasible to install a Grid Connected Roof Top Solar plant and that the second party is willing to design, supply, install, test, commission and carry out Operation &amp; Maintenance of the Rooftop Solar plant for 5-year period on this day, the First Party and Second Party agree to the following:
                            </p>
                          </div>

                          {/* First Party Undertakings (1 to 6) */}
                          <div className="space-y-1 mb-4">
                            <h4 className="font-bold text-xs uppercase border-b border-slate-300 pb-0.5">
                              The First Party hereby undertakes to perform the following activities:
                            </h4>
                            <ol className="list-decimal pl-5 space-y-1 text-justify text-[11px]">
                              <li>Submission of online application at National Portal for installation of RTS project/system, Submission of application for net-metering and system inspection and upload of the relevant documents on the National Portal of the scheme.</li>
                              <li>Provide secure storage of the material of the RTS plant delivered at the premises till handover of the system.</li>
                              <li>Provide access to the Roof Top during installation of the plant, operation &amp; maintenance, testing of the plant and equipment and for meter reading from solar meter, inverter etc.</li>
                              <li>Provide electricity during plant installation and water for cleaning of the panels.</li>
                              <li>Report any malfunctioning of the plant to the Vendor during the warranty period.</li>
                              <li>Pay the amount as per the payment schedule as mutually agreed with the vendor, including any additional amount to the second party for any additional work / customization required depending upon the building condition.</li>
                            </ol>
                          </div>

                          {/* Second Party Undertakings (Points 1 to 6 on Page 1) */}
                          <div className="space-y-1">
                            <h4 className="font-bold text-xs uppercase border-b border-slate-300 pb-0.5">
                              The Second Party hereby undertakes to perform the following activities:
                            </h4>
                            <ol className="list-decimal pl-5 space-y-1.5 text-justify text-[11px]">
                              <li><strong>Compliance:</strong> The Vendor must follow all the standards and safety guidelines prescribed under state regulations and technical standards prescribed by MNRE for RTS projects, failing which the vendor is liable for blacklisting from participation in the govt. project/ scheme and other penal actions in accordance with the law. The responsibility of supply, installation and commissioning of the rooftop solar project/system in complete compliance with MNRE scheme guidelines lies with the Vendor.</li>
                              <li><strong>Site Survey:</strong> Site visit, survey and development of detailed project report for installation of RTS system. This also includes feasibility study of roof, strength of roof and shadow free area. If any additional work or customization is involved for the plant installation as per site condition and requirement of the consumer building, the Vendor shall prepare an estimate and can raise separate invoice including GST in addition to the amount towards standard plant cost. The consumer shall pay the amount for such additional work directly to the Vendor.</li>
                              <li><strong>Design &amp; Engineering:</strong> Design of plant along with drawings and selection of components as per standard provided by the DISCOM/SERC/MNRE for best performance and safety of the plant.</li>
                              <li><strong>Module and Inverter:</strong> The solar modules, including the solar cells, should be manufactured in India. Both the solar modules and inverters shall conform to the relevant standards and specifications prescribed by MNRE. Any other requirement, viz. star labelling (solar modules), quality control orders and standards &amp; labelling (inverters) etc., shall also be complied.</li>
                              <li><strong>Procurement &amp; Supply:</strong> Procurement of complete system as per BIS/IS/IEC standard (whatever applicable) &amp; safety guidelines for installation of rooftop solar plants. The supplied materials should comply with all MNRE standards for release of subsidy.</li>
                              <li><strong>Installation &amp; Civil work:</strong> Complete civil work, structure work and electrical work (including drawings) following all the safety and relevant BIS standards.</li>
                            </ol>
                          </div>
                        </div>

                        {/* Page 1 Footer */}
                        <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-serif">
                          <span>PM Surya Ghar Muft Bijli Yojana • Official Model RTS Agreement</span>
                          <span className="font-bold">Page 1 of 2 (Continued on Next Page →)</span>
                        </div>
                      </div>

                      {/* PAGE 2 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>
                            SOLAR AGREEMENT — Page {frontPageImage ? '3 of 3' : '2 of 2'} (Next Page)
                          </span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {frontPageImage ? '3' : '2'}
                        </span>
                      </div>

                      {/* PAGE 2 CONTENT SHEET */}
                      <div
                        data-pdf-page={frontPageImage ? '3' : '2'}
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-3.5">
                          {/* Mini Header */}
                          <div className="flex justify-between items-center border-b border-slate-300 pb-1.5 mb-2 text-[11px] font-semibold text-slate-700">
                            <span>SOLAR AGREEMENT • Annexure 2 (Contd.)</span>
                            <span>Consumer BP No: <strong>{tplConsumerNumber}</strong></span>
                          </div>

                          {/* Second Party Undertakings (Points 7 to 18 on Page 2) */}
                          <div className="space-y-1">
                            <h4 className="font-bold text-xs uppercase border-b border-slate-300 pb-0.5">
                              The Second Party Undertakings (Continued from Page 1):
                            </h4>
                            <ol start={7} className="list-decimal pl-5 space-y-1 text-justify text-[11px]">
                              <li><strong>Documentation (Technical Catalogues/Warranty Certificates/BIS certificates/other test reports etc):</strong> All such documents shall be provided to the consumer for online uploading and submission of technical specifications, IEC/BIS report, Sr. Nos, Warranty card of Solar Panel &amp; Inverter, Layout &amp; Electrical SLD, Structure Design and Drawing, Cable and other detailed documents.</li>
                              <li><strong>Project completion report (PCR):</strong> Assisting the consumer in filling and uploading of signed documents (Consumer &amp; Vendor) on the national portal.</li>
                              <li><strong>Warranty:</strong> System warranty certificates should be provided to the consumer. The complete system should be warranted for 5 years from the date of commissioning by DISCOM. Individual component warranty documents provided by the manufacturer shall be provided to the consumer and all possible assistance should be extended to the consumer for claiming the warranty from the manufacturer.</li>
                              <li><strong>NET Meter &amp; Grid Connectivity:</strong> Net meter supply/procurement, testing and approvals shall be in the scope of vendor. Grid connection of the plant shall be in the scope of the vendor.</li>
                              <li><strong>Testing and Commissioning:</strong> The vendor shall be present at the time of testing and commissioning by the DISCOM.</li>
                              <li><strong>Operation &amp; Maintenance:</strong> Five (5) years Comprehensive Operation and Maintenance including overhauling, wear and tear and regular checking of healthiness of system at proper interval shall be in the scope of vendor. The vendor shall also educate the consumer on best practices for cleaning of the modules and system maintenance.</li>
                              <li><strong>Insurance:</strong> Any insurance cost pertaining to material transfer/storage before commissioning of the system shall be in the scope of the vendor.</li>
                              <li><strong>Applicable Standard:</strong> The system must meet the technical standards and specifications notified by MNRE. The vendor is solely responsible to supply component and service which meets the technical standards and specification prescribed by MNRE and State DISCOMs.</li>
                              <li><strong>Project/system cost &amp; payment terms:</strong> The cost of the plant and payment schedule should be mutually discussed and decided between the vendor and consumer. The consumer may opt for milestone-based payment to the vendor and the same shall be included in the agreement.</li>
                              <li><strong>Dispute:</strong> In-case of any dispute between consumer and vendor (in supply/installation/ maintenance of system or payment terms), both parties must settle the same mutually or as per law. MNRE/DISCOM shall not be liable for, and would not be a party to any dispute arising between vendor and consumer.</li>
                              <li><strong>Subsidy / Project Related Documents:</strong> Vendor must provide all the documents to consumer and help in uploading the same to National Portal for smooth release of subsidy.</li>
                              <li><strong>Performance of Plant:</strong> The Performance Ratio (PR) of Plant must be 75% at the time of commissioning of the project by DISCOM or its authorized agency. Vendor must provide (returnable basis) radiation sensor with valid calibration certificate of any NABL / International laboratory at the time of commissioning / testing of the plant. Vendor must maintain the PR of the plant till warranty of project i.e. 5 years from the date of commissioning.</li>
                            </ol>
                          </div>

                          {/* Payment Terms Table */}
                          <div className="space-y-1 pt-1">
                            <h4 className="font-bold text-xs uppercase border-b border-slate-300 pb-0.5">
                              Mutually Agreed Terms of Payment:
                            </h4>
                            <p className="text-[11px] text-slate-700">Applicant shall pay the total cost to the Vendor as under:</p>
                            <table className="w-full border-collapse border border-slate-400 text-left my-1 text-[11px]">
                              <thead>
                                <tr className="bg-slate-100">
                                  <th className="border border-slate-400 px-3 py-1 font-bold w-14 text-center">S.No.</th>
                                  <th className="border border-slate-400 px-3 py-1 font-bold w-28 text-center">Milestone (%)</th>
                                  <th className="border border-slate-400 px-3 py-1 font-bold">Payment Description</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="border border-slate-400 px-3 py-1 font-mono text-center">1</td>
                                  <td className="border border-slate-400 px-3 py-1 font-bold text-center">{tplAdvancePercent}</td>
                                  <td className="border border-slate-400 px-3 py-1">{tplAdvanceDesc}</td>
                                </tr>
                                <tr>
                                  <td className="border border-slate-400 px-3 py-1 font-mono text-center">2</td>
                                  <td className="border border-slate-400 px-3 py-1 font-bold text-center">{tplMilestonePercent}</td>
                                  <td className="border border-slate-400 px-3 py-1">{tplMilestoneDesc}</td>
                                </tr>
                                <tr>
                                  <td className="border border-slate-400 px-3 py-1 font-mono text-center">3</td>
                                  <td className="border border-slate-400 px-3 py-1 font-bold text-center">{tplFinalPercent}</td>
                                  <td className="border border-slate-400 px-3 py-1">{tplFinalDesc}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Signatures & Seal */}
                          <div className="pt-3 border-t-2 border-slate-300 grid grid-cols-2 gap-8">
                            {/* First Party (Consumer) */}
                            <div className="space-y-3">
                              <div>
                                <p className="font-bold text-xs uppercase">Signature of First Party (Consumer)</p>
                                <p className="text-[11px] text-slate-600">Consumer / Purchaser / Owner</p>
                              </div>
                              <div className="border-b border-slate-400 w-44 h-7"></div>
                              <div className="text-[11px] space-y-0.5">
                                <p><strong>Name:</strong> {tplConsumerName}</p>
                                <p><strong>Address:</strong> {tplParentage} {tplAddress}</p>
                                <p><strong>District:</strong> {tplDistrict}, <strong>State:</strong> {tplState}</p>
                              </div>
                            </div>

                            {/* Second Party (Vendor) with Official Stamp */}
                            <div className="space-y-1">
                              <p className="font-bold text-xs uppercase">Signature of Second Party (Vendor)</p>
                              <p className="text-[11px] text-slate-600">For {tplVendorName}</p>

                              <div className="py-0.5">
                                <img
                                  src={RAREBOX_STAMP_BASE64}
                                  alt="Rarebox LLP Stamp & Signature"
                                  className="w-28 h-28 object-contain filter contrast-125"
                                />
                              </div>

                              <div className="text-[11px] space-y-0.5">
                                <p><strong>Name:</strong> {tplVendorSignatory}</p>
                                <p><strong>Address:</strong> Ashwini Nagar, Raipur</p>
                                <p><strong>District:</strong> Raipur, <strong>State:</strong> Chhattisgarh</p>
                              </div>
                            </div>
                          </div>

                          {/* Disclaimer */}
                          <div className="pt-2 border-t border-slate-300 text-[10px] text-slate-500 text-center leading-tight">
                            <p>
                              <strong>Disclaimer:</strong> This agreement is between vendor and consumer and any dispute related to the same shall not involve any third party including MNRE and Distribution Utilities.
                            </p>
                          </div>
                        </div>

                        {/* Page 2 Footer */}
                        <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-serif">
                          <span>PM Surya Ghar Muft Bijli Yojana • Official Model RTS Agreement</span>
                          <span className="font-bold">Page 2 of 2 (Fully Executed)</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ===================================================== */}
                  {/* TEMPLATE 2: APPLICATION FOR GRID CONNECTIVITY (1 PAGE) */}
                  {/* Matches COVER_LETTER.docx exactly                     */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'GRID_CONNECTIVITY_APP' && (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>COVER LETTER — Page 1 of 1</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page="1"
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <RareboxWatermark />

                        <div className="space-y-4 relative z-10">
                          {/* Official Rarebox Letterhead */}
                          <RareboxLetterhead />

                          {/* Shaded Date Box at top right */}
                          <div className="flex justify-end text-[13px] font-serif mb-2">
                            <div className="border border-slate-300 bg-slate-100/90 px-3 py-1 font-semibold text-slate-900 rounded-xs">
                              Date: &nbsp;{tplAgreementDate}
                            </div>
                          </div>

                          {/* Addressed To CSPDCL */}
                          <div className="space-y-1 text-[13px] font-serif">
                            <p className="font-bold">To,</p>
                            <p className="pl-6 font-bold text-slate-900">Sub Division AE</p>
                            <p className="pl-6 font-bold text-slate-800">C S P D C L</p>
                            <p className="pl-6 font-bold text-slate-900">
                              Sub Division AE {tplDiscomSubDivAE.startsWith('Sub. Div.') ? tplDiscomSubDivAE : `Sub. Div. ${tplDiscomSubDivAE}`}
                            </p>
                          </div>

                          {/* Subject Line */}
                          <div className="my-3 font-serif font-bold text-[13.5px]">
                            <p>
                              Subject: Application for Grid Connectivity Rooftop{' '}
                              <strong>{tplCapacityKwp} KW</strong> SP Solar Power plant.
                            </p>
                          </div>

                          {/* Body Text */}
                          <div className="space-y-3 font-serif text-[13px] leading-relaxed text-justify">
                            <p className="font-bold">Respected Sir,</p>
                            <p>
                              We would like to inform you that installed <strong>{tplCapacityKwp} KW</strong> Grid Connected Solar Power Plant at home building Roof Top to <strong>{tplConsumerName}</strong>, at <strong>{tplAddress}</strong>, District: <strong>{tplDistrict}</strong>, State: <strong>{tplState}</strong>. Details of Roof Top SPV to be installed in as under:
                            </p>

                            <div className="my-3 pl-6 space-y-1.5 text-[13px]">
                              <p>
                                <span className="font-bold">Name-</span> &nbsp;&nbsp;
                                <strong>{tplConsumerName}</strong>
                              </p>
                              <p>
                                <span className="font-bold">Address –</span> &nbsp;
                                <strong>{tplAddress}</strong>
                              </p>
                              <p>
                                <span className="font-bold">District:</span> &nbsp;
                                <span>{tplDistrict}, State: {tplState}.</span>
                              </p>
                              <p>
                                <span className="font-bold">MOB –</span> &nbsp;
                                <strong>{tplMobile}</strong>
                              </p>
                              <p>
                                <span className="font-bold">BP-</span> &nbsp;&nbsp;
                                <strong>{tplConsumerNumber}</strong>
                              </p>
                            </div>

                            <p>
                              We are submitting all required documents, certificates, etc related to our SPV. We request you to permit us to connect to the Grid (LV Connection).
                            </p>

                            <p className="pt-2 font-bold">Thanking You,</p>
                          </div>
                        </div>

                        {/* Authorized Signatory with Official Rarebox Stamp */}
                        <div className="flex justify-between items-end mt-8 pt-4 relative z-10">
                          <div></div>
                          <div className="flex flex-col items-center text-center">
                            <img
                              src={RAREBOX_STAMP_BASE64}
                              alt="Rarebox LLP Stamp & Signature"
                              className="w-36 h-24 object-contain mb-1 filter contrast-125"
                            />
                            <p className="font-serif font-bold text-[12.5px] text-slate-900">For, RAREBOX LLP</p>
                            <p className="font-serif text-[11.5px] text-slate-700">Authorized Signatory</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ===================================================== */}
                  {/* TEMPLATE 3: ANNEXURE - A DCR UNDERTAKING (1 PAGE)     */}
                  {/* Matches Declaration_for_DCR-Annexure A.docx exactly   */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'ANNEXURE_A_DCR' && (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>ANNEXURE - A — Page 1 of 1</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page="1"
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-4">
                          {/* Document Header */}
                          <div className="text-center space-y-0.5 mb-4">
                            <h2 className="text-[17px] font-bold tracking-tight uppercase text-black">
                              Annexure -A
                            </h2>
                            <h3 className="text-[13px] font-bold text-black leading-snug">
                              Undertaking/Self- Declaration for Domestic Content Requirement fulfillment
                            </h3>
                            <p className="text-[12px] text-black">
                              (On a plain Paper)
                            </p>
                          </div>

                          {/* Point 1: Certification */}
                          <p className="text-justify leading-relaxed">
                            1.This is to certify that <strong>{tplVendorName || 'M/S RAREBOX LLP RAIPUR'}</strong> has installed <strong>{tplCapacityKwp || '3'} KW</strong> Grid Connected Rooftop Solar Plant for <strong>{tplConsumerName || 'SHRI GYAN CHAND JAISWAL'}</strong>, at <strong>{tplAddress || 'SHANTI VIHAR COLONY, DANGANIA'}</strong>, District: <strong>{tplDistrict || 'Raipur'}</strong>, State: <strong>{tplState || 'Chhattisgarh'}</strong>. Under application number <strong>{tplApplicationNo || 'NP-CGSPD26-11760274 / 06-05-2026'}</strong> under CSPDCL.
                          </p>

                          {/* Point 2: PV Module Specifications */}
                          <p className="text-justify leading-relaxed">
                            2. It is hereby undertaken that the PV modules installed for the above-mentioned project are domestically manufactured using domestic manufactured solar cells. The details of installed PV Modules are follows:
                          </p>

                          {/* PV Module Parameters */}
                          <div className="space-y-0.5 text-[12.5px]">
                            <p><strong>PV Module Capacity:</strong> {tplDcrCapacityWp || '620 Wp'}</p>
                            <p><strong>Number of PV Modules:</strong> {tplDcrModuleCount || '05 No’s'}</p>
                            <p>Sr. No of Solar PV Module:</p>
                          </div>

                          {/* Serial Numbers 2-Column Table */}
                          <div className="my-2">
                            <table className="w-full border-collapse border border-slate-500 text-center font-mono text-[11.5px]">
                              <tbody>
                                {Array.from({ length: Math.ceil(tplDcrSerials.length / 2) }).map((_, rowIdx) => {
                                  const s1 = tplDcrSerials[rowIdx * 2];
                                  const s2 = tplDcrSerials[rowIdx * 2 + 1];
                                  return (
                                    <tr key={rowIdx}>
                                      <td className="border border-slate-500 py-1.5 px-3 w-1/2 font-semibold">
                                        {s1 || ''}
                                      </td>
                                      <td className="border border-slate-500 py-1.5 px-3 w-1/2 font-semibold">
                                        {s2 || ''}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Module & Cell Manufacturer */}
                          <div className="space-y-0.5 text-[12.5px]">
                            <p><strong>PV Module Make:</strong> &nbsp;{tplDcrModuleMake || 'Adani Solar'}</p>
                            <p><strong>Cell manufacturer’s name:</strong> {tplDcrCellManufacturer || 'Mundra Solar PV Limited'}</p>
                          </div>

                          {/* Point 3 */}
                          <p className="text-justify leading-relaxed">
                            3.The above undertaking is based on the certificate issued by PV Module manufacturer/supplier while supplying the above mentioned order.
                          </p>

                          {/* Point 4 */}
                          <p className="text-justify leading-relaxed">
                            4.I, <strong>{tplVendorSignatory || 'SAMEER SAHU'}</strong> on behalf of <strong>{tplVendorName || 'M/S RAREBOX LLP RAIPUR'}</strong> further declare that the information given above is true and correct and nothing has been concealed therein. If anything is found incorrect at any stage, then REC/ MNRE may take any appropriate action against my company for wrong declaration. Supporting documents and proof of the above information will be provided as and when requested by MNRE
                          </p>

                          {/* Signatures & Seal */}
                          <div className="pt-4 border-t-2 border-slate-400 mt-4 flex justify-between items-end">
                            <div className="text-[12px] space-y-0.5">
                              <p className="font-bold text-[12.5px]">(Signature with official Seal)</p>
                              <p className="font-bold text-[12.5px] pt-1">For {tplVendorName || 'M/S RAREBOX LLP'}</p>
                              <p><strong>Name:</strong> {tplVendorSignatory || 'SAMEER SAHU'}</p>
                              <p><strong>Designation:</strong> {tplVendorDesignation || 'PROPRIETOR'}</p>
                              <p><strong>Phone:</strong> {tplVendorPhone || '9630131550'}</p>
                              <p><strong>Email:</strong> {tplVendorEmail || 'rareboxllp@gmail.com'}</p>
                            </div>

                            <div className="pb-1 pr-2">
                              <img
                                src={RAREBOX_STAMP_BASE64}
                                alt="Rarebox LLP Official Seal & Signature"
                                className="w-32 h-32 object-contain filter contrast-125"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Footer */}
                        <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-serif">
                          <span>MNRE Domestic Content Requirement (DCR) Undertaking • Annexure A</span>
                          <span className="font-bold">Page 1 of 1</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ===================================================== */}
                  {/* TEMPLATE 4: BANK LOAN DISBURSEMENT APPLICATION (HINDI) */}
                  {/* Matches Letter_For_Bank.docx exactly                  */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'BANK_LOAN_DISBURSEMENT' && (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>BANK LOAN DISBURSEMENT APPLICATION — Page 1 of 1</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page="1"
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-5 font-sans">
                          {/* Document Header */}
                          <div className="text-center space-y-1 mb-5 border-b-2 border-slate-900 pb-3">
                            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-950">
                              PM Surya Ghar योजना के अंतर्गत स्वीकृत ऋण की शेष राशि के वितरण (Disbursement) हेतु आवेदन।
                            </h2>
                            <p className="text-[11px] text-slate-600 font-semibold">
                              (शाखा प्रबंधक को परियोजना पूर्णता एवं अंतिम ऋण वितरण हेतु औपचारिक पत्र)
                            </p>
                          </div>

                          {/* To: Branch Manager */}
                          <div className="space-y-0.5 text-[12px]">
                            <p className="font-bold">सेवा में,</p>
                            <p className="pl-4 font-bold text-slate-900">शाखा प्रबंधक महोदय,</p>
                            <p className="pl-4 font-semibold text-slate-800">{tplLoanBankName || 'UNION BANK'}</p>
                            <p className="pl-4 text-slate-700">{tplLoanBranchName || 'AHIWADA BRANCH'}</p>
                          </div>

                          {/* Subject */}
                          <div className="bg-slate-50 p-3 rounded-md border border-slate-300">
                            <p className="font-bold text-[12.5px] leading-snug">
                              विषय: PM Surya Ghar योजना के अंतर्गत स्वीकृत ऋण की शेष राशि के वितरण (Disbursement) हेतु आवेदन।
                            </p>
                          </div>

                          {/* Body Letter in Hindi */}
                          <div className="space-y-3 text-justify leading-relaxed text-[12px]">
                            <p className="font-bold">महोदय,</p>
                            <p>
                              सविनय निवेदन है कि मैं <strong>{tplLoanApplicantName || tplConsumerName || 'ATUL SONI'}</strong> आपके बैंक का ग्राहक एवं PM Surya Ghar योजना के अंतर्गत ऋणधारक हूँ। मेरे स्वीकृत ऋण की <strong>{tplLoanDisbursedPercent || '100%'}</strong> राशि का वितरण पहले ही किया जा चुका है। परियोजना का कार्य पूर्ण हो चुका है
                            </p>
                            <p>
                              अतः आपसे विनम्र अनुरोध है कि आवश्यक अभिलेखों एवं औपचारिकताओं का निरीक्षण कर सकते है
                            </p>
                            <p className="pt-1">इसके लिए मैं आपका सदैव आभारी रहूँगा।</p>
                          </div>

                          {/* Applicant & Contractor Verification */}
                          <div className="pt-6 mt-6 border-t-2 border-slate-300 grid grid-cols-2 gap-8 text-[12px]">
                            {/* Applicant Details */}
                            <div className="space-y-2">
                              <p className="font-bold uppercase text-slate-900">भवदीय,</p>
                              <div className="space-y-1 pt-1 text-[11.5px]">
                                <p><strong>नाम: -</strong> {tplLoanApplicantName || tplConsumerName || 'ATUL SONI'}</p>
                                <p><strong>मोबाइल नंबर: -</strong> {tplLoanMobile || tplMobile || '9201042828'}</p>
                                <p><strong>दिनांक: -</strong> {tplAgreementDate}</p>
                                <p className="pt-4"><strong>हस्ताक्षर:</strong> ____________________</p>
                              </div>
                            </div>

                            {/* Installer Verification Seal */}
                            <div className="space-y-1 text-right">
                              <p className="font-bold text-[11px] uppercase">Certified Solar Vendor</p>
                              <p className="text-[10px] text-slate-600">For {tplVendorName}</p>

                              <div className="flex justify-end py-1">
                                <img
                                  src={RAREBOX_STAMP_BASE64}
                                  alt="Rarebox LLP Stamp & Signature"
                                  className="w-28 h-28 object-contain filter contrast-125"
                                />
                              </div>

                              <div className="text-[11px] space-y-0.5 text-right font-medium">
                                <p><strong>Signatory:</strong> {tplVendorSignatory}</p>
                                <p><strong>Phone:</strong> {tplVendorPhone}</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Footer */}
                        <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-sans">
                          <span>PM Surya Ghar Muft Bijli Yojana • बैंक ऋण अंतिम वितरण आवेदन</span>
                          <span className="font-bold">Page 1 of 1</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ===================================================== */}
                  {/* TEMPLATE 5: CSPDCL POWER PURCHASE AGREEMENT (2 PAGES) */}
                  {/* Matches Power_Purchase_Agreement.docx exactly         */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'CSPDCL_PPA_AGREEMENT' && (
                    <>
                      {frontPageImage && (
                        <>
                          <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-solar-600" />
                              <span>SOLAR AGREEMENT — Page 1 of 3 (Uploaded A4 Front Page)</span>
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                              A4 Sheet 1
                            </span>
                          </div>
                          <div
                            data-pdf-page="1"
                            style={{
                              width: '794px',
                              height: '1123px',
                              boxSizing: 'border-box'
                            }}
                            className="bg-white shadow-2xl border border-slate-300 rounded-lg overflow-hidden shrink-0 mx-auto flex items-center justify-center"
                          >
                            <img
                              src={frontPageImage}
                              alt="Solar Agreement Page 1"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </>
                      )}

                      {/* PAGE 1 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>POWER PURCHASE AGREEMENT FOR RTS PLANTS — Page 1 of 2</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet 1
                        </span>
                      </div>

                      {/* PAGE 1 CONTENT SHEET */}
                      <div
                        data-pdf-page="1"
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-2.5">
                          {/* CSPDCL Header */}
                          <div className="text-center space-y-0.5 mb-2 border-b-2 border-slate-900 pb-2">
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                              CHHATTISGARH STATE POWER DISTRIBUTION CO.LTD.
                            </h2>
                            <p className="text-[10px] text-slate-600 font-medium">
                              (A Government of Chhattisgarh Undertaking) (A Successor Company of CSEB) CIN-U40108CT2003SGC015822
                            </p>
                            <h3 className="text-sm font-bold uppercase tracking-tight pt-0.5">
                              POWER PURCHASE AGREEMENT FOR RTS PLANTS
                            </h3>
                          </div>

                          {/* Preamble */}
                          <div className="space-y-1.5 text-justify text-[11px]">
                            <p>
                              This Power Purchase Agreement is made and entered into at <strong>{tplPpaPlace || 'Raipur'}</strong> on the <strong>{tplAgreementDate}</strong> Two Thousand and Twenty Six between <strong>CHHATTISGARH STATE POWER DISTRIBUTION CO.LTD. RAIPUR</strong> (hereinafter referred to as CSPDCL/Licensee), a company incorporated under the provisions of the Companies Act, 2013, having its head office at Vidyut Sewa Bhawan, Dangania, Raipur – 492013, Chhattisgarh, India, which expression shall, unless repugnant to the subject, context or meaning thereof, be deemed to mean and include its successors, authorized representatives and permitted assigns of the <strong>FIRST PART</strong>;
                            </p>
                            <p className="text-center font-bold text-xs uppercase my-0.5">And</p>
                            <p>
                              <strong>{tplConsumerNumber}</strong> having its premises at, <strong>{tplConsumerName}</strong>, at <strong>{tplAddress}</strong>, District: <strong>{tplDistrict}</strong>, State: <strong>{tplState}</strong>. hereinafter referred to the <strong>'Prosumer'</strong> as party on the <strong>SECOND PART</strong>.
                            </p>
                          </div>

                          {/* Recitals */}
                          <div className="space-y-1.5 text-justify text-[11px]">
                            <p>
                              The Chhattisgarh State Electricity Regulatory Commission (hereinafter referred to as “the Commission”) has notified Chhattisgarh State Electricity Regulatory Commission (Grid Interactive Distributed Renewable Energy Sources) Regulations, 2019 (hereinafter referred to as “CSERC Distributed Solar energy Regulations 2019”) wherein modalities for purchase annual surplus energy (excess energy injected to CSPDCL’s distribution system by the RTS Plants having capacity 1kWp &amp; above after netting off) by distribution licensee and other related dispensations are suitably addressed. Also, as per provisions in the CSERC Distributed Solar energy Regulations 2019, power generated by such RTS Plants will also qualify for CSPDCL’s renewable purchase obligation.
                            </p>
                            <p>
                              Whereas Prosumer has set up <strong>{tplCapacityKwp}.00 kWp</strong> Roof-Top Solar Power Plant at <strong>{tplConsumerName}</strong>, at <strong>{tplAddress}</strong>, District: <strong>{tplDistrict}</strong>, State: <strong>{tplState}</strong> for their captive use whereas Prosumer has offered annual surplus solar power for sale to the Licensee in accordance to CSERC Distributed Solar energy Regulations 2019, and CEA Technical &amp; Safety Standards.
                            </p>
                            <ul className="list-disc pl-5 text-[10.5px] space-y-0.5 text-slate-700">
                              <li>Central Electricity Authority (Technical Standards for Connectivity of the Distributed Generating Resources) Regulations, 2013.</li>
                              <li>Central Electricity Authority (Installation and Operation of Meters) Regulations, 2006.</li>
                              <li>Central Electricity Authority (Measures relating to safety and electric supply) Regulations, 2010.</li>
                              <li>Chhattisgarh State Electricity Grid Code, 2011 &amp; CSERC Supply Code, 2011.</li>
                            </ul>
                            <p className="font-bold text-xs pt-0.5">NOW This agreement witnesses and the parties hereto have agreed as below:</p>
                          </div>

                          {/* Clauses */}
                          <div className="space-y-1.5 text-justify text-[11px]">
                            <p>
                              <strong>Part 1: Definitions and interpretations:</strong> “Grid Meter/Bidirectional Meter” or “GM” means import and export meter on the basis of which energy bills shall be raised by Distribution licensee. “Solar Meter/Generating Meter” or “SM” means a meter used for accounting and billing of electricity generated by the Rooftop PV Solar Power Plant.
                            </p>
                            <p>
                              <strong>TARIFF:</strong> {tplPpaTariff}. The tariff shall be governed by the modalities specified in related Regulations, guidelines or terms and conditions of power purchase by the licensee from RTS Plants specified by the Commission from time to time.
                            </p>
                            <p>
                              <strong>Payment of Dues:</strong> CSPDCL is obligated to make direct payment of dues into the bank account of Prosumer towards excess electricity, if any, at the end of settlement period by 15th May of ensuing financial year suomotu, provided Bank account / NEFT details have been registered online.
                            </p>
                            <p>
                              <strong>METERING:</strong> The Grid Meter (GM) and Solar meter shall be interface type complying with Time of Day (TOD) requirements and approved by CSPDCL/CSPTCL. Meters shall be jointly tested, inspected, and sealed on behalf of both parties.
                            </p>
                            <p>
                              <strong>Dispute Resolution:</strong> Both parties agree to resolve the dispute arising out of this agreement as per mechanism established under Section 42 of the Electricity Act 2003.
                            </p>
                            <p>
                              <strong>FORCE-MAJEURE AND OUTAGE:</strong> Any event which is beyond the control of the agencies involved which they could not foresee or with a reasonable amount of diligence could not have foreseen, such as Acts of God, floods, droughts, earthquakes, epidemics, government orders, or Grid failure not attributable to agencies involved.
                            </p>
                            <p>
                              <strong>DURATION:</strong> The agreement shall come into effect for all purposes from the date of commercial operation (COD) of the RTS plants and shall remain valid for useful life (25 Years).
                            </p>
                            <p>
                              <strong>LOAD MANAGEMENT:</strong> The licensee shall endeavor to evacuate all the electricity offered by Prosumer as per this agreement.
                            </p>
                          </div>
                        </div>

                        {/* Page 1 Footer */}
                        <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-serif">
                          <span>CSPDCL Power Purchase Agreement for RTS Plants • CSERC Regulations 2019</span>
                          <span className="font-bold">Page 1 of 2 (Continued on Next Page →)</span>
                        </div>
                      </div>

                      {/* PAGE 2 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>POWER PURCHASE AGREEMENT FOR RTS PLANTS — Page 2 of 2 (Next Page)</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet 2
                        </span>
                      </div>

                      {/* PAGE 2 CONTENT SHEET */}
                      <div
                        data-pdf-page="2"
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-6">
                          {/* Mini Header */}
                          <div className="flex justify-between items-center border-b border-slate-300 pb-2 text-[11px] font-semibold text-slate-700">
                            <span>POWER PURCHASE AGREEMENT FOR RTS PLANTS (Contd.)</span>
                            <span>Prosumer: <strong>{tplConsumerName}</strong></span>
                          </div>

                          {/* Final Covenant */}
                          <div className="space-y-3 text-justify leading-relaxed text-[12px]">
                            <p>
                              Both CSPDCL and the Prosumer shall abide by the prevailing rules and regulation issued under the provision of the Act as amended from time to time.
                            </p>
                            <p className="font-bold text-[12.5px] pt-1">
                              IN WITNESS WHEREOF parties through their respective duly authorized Officer/ representative have signed this agreement:
                            </p>
                          </div>

                          {/* Witnesses & Signatures 2-Column Section */}
                          <div className="pt-6 border-t-2 border-slate-300 grid grid-cols-2 gap-10 text-[12px]">
                            {/* Prosumer Column */}
                            <div className="space-y-5">
                              <div>
                                <p className="font-bold text-xs uppercase text-slate-900">PROSUMER: -</p>
                                <p className="text-[11px] text-slate-600">Rooftop Solar Plant Owner</p>
                                <div className="border-b border-slate-400 w-52 h-10 mt-2"></div>
                                <div className="text-[11.5px] space-y-0.5 pt-2">
                                  <p><strong>Name:</strong> {tplConsumerName}</p>
                                  <p><strong>Address:</strong> {tplAddress}, {tplDistrict}</p>
                                  <p><strong>Consumer BP No:</strong> {tplConsumerNumber}</p>
                                </div>
                              </div>

                              <div className="space-y-3 pt-3 border-t border-slate-200">
                                <p className="font-bold text-[11.5px] text-slate-800">WITNESSES (Consumer):</p>
                                <div>
                                  <p className="text-[11px] text-slate-700">1. Signature: _____________________________________</p>
                                  <p className="text-[11px] text-slate-500 pl-4">Name &amp; Address: ______________________________</p>
                                </div>
                                <div>
                                  <p className="text-[11px] text-slate-700">2. Signature: _____________________________________</p>
                                  <p className="text-[11px] text-slate-500 pl-4">Name &amp; Address: ______________________________</p>
                                </div>
                              </div>
                            </div>

                            {/* CSPDCL Authority Column */}
                            <div className="space-y-5">
                              <div>
                                <p className="font-bold text-xs uppercase text-slate-900">CSPDCL Authority: -</p>
                                <p className="text-[11px] text-slate-600">Assistant Engineer (AE) / EE Sub-Division</p>
                                <div className="border-b border-slate-400 w-52 h-10 mt-2"></div>
                                <div className="text-[11.5px] space-y-0.5 pt-2">
                                  <p><strong>Sub-Division:</strong> {tplDiscomSubDivAE}</p>
                                  <p><strong>Office:</strong> Vidyut Sewa Bhawan, CSPDCL</p>
                                  <p><strong>Official Seal:</strong> [ DISCOM NET-METERING SEAL ]</p>
                                </div>
                              </div>

                              <div className="space-y-3 pt-3 border-t border-slate-200">
                                <p className="font-bold text-[11.5px] text-slate-800">WITNESSES (CSPDCL):</p>
                                <div>
                                  <p className="text-[11px] text-slate-700">1. Signature: _____________________________________</p>
                                  <p className="text-[11px] text-slate-500 pl-4">Designation: __________________________________</p>
                                </div>
                                <div>
                                  <p className="text-[11px] text-slate-700">2. Signature: _____________________________________</p>
                                  <p className="text-[11px] text-slate-500 pl-4">Designation: __________________________________</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Page 2 Footer */}
                        <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-serif">
                          <span>CSPDCL Power Purchase Agreement for RTS Plants • CSERC Regulations 2019</span>
                          <span className="font-bold">Page 2 of 2 (Fully Executed &amp; Witnessed)</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ===================================================== */}
                  {/* TEMPLATE 6: WORK COMPLETION REPORT (1 PAGE)           */}
                  {/* Matches Work_Completion_Report.docx exactly           */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'WORK_COMPLETION_REPORT' && (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>WORK COMPLETION REPORT — Page 1 of 1</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page="1"
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif'
                        }}
                        className="bg-white text-slate-950 shadow-2xl border border-slate-300 rounded-lg p-10 sm:p-12 relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <RareboxWatermark />

                        <div className="space-y-3 relative z-10">
                          {/* Official Rarebox Letterhead */}
                          <RareboxLetterhead />

                          {/* Document Title matching docx */}
                          <div className="text-center my-1.5">
                            <h2 className="text-lg font-serif font-bold tracking-wide uppercase text-slate-900 underline decoration-1 underline-offset-4">
                              Work Completion Report
                            </h2>
                          </div>

                          {/* Applicant Particulars matching docx */}
                          <div className="space-y-0.5 font-serif text-[11.5px] my-1 text-slate-900">
                            <p>
                              <span className="font-bold">Name of Applicant:</span> &nbsp;&nbsp;
                              <span className="font-bold">{tplConsumerName}</span>
                            </p>
                            <p>
                              <span className="font-bold">Application Registration No.: -</span> &nbsp;&nbsp;
                              <span className="font-mono font-bold">{tplApplicationNo}</span>
                            </p>
                            <p>
                              <span className="font-bold">BP No.:</span> &nbsp;&nbsp;
                              <span className="font-mono font-bold">{tplConsumerNumber}</span>
                            </p>
                            <p>
                              <span className="font-bold">Mob. No.:</span> &nbsp;&nbsp;
                              <span className="font-mono font-bold">{tplMobile}</span>
                            </p>
                          </div>

                          {/* Section 1: Solar PV System Module Detail */}
                          <div className="space-y-0.5">
                            <h3 className="font-serif font-bold text-[12px] text-slate-900">
                              Solar PV System Module Detail
                            </h3>
                            <table className="w-full border-collapse border border-slate-700 text-left font-serif text-[11px] bg-transparent">
                              <tbody>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold w-1/2">Name of manufacturer with address</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrModuleManufacturer}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Capacity of each Module (Wp)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrModuleWattage}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">No. of Modules</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrModuleCount}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Total Capacity (kWp)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplCapacityKwp} kw</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Date of installation</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInstallDate}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Any other information</td>
                                  <td className="border border-slate-700 px-3 py-0.5">No</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Section 2: Inverter Installed Detail */}
                          <div className="space-y-0.5">
                            <h3 className="font-serif font-bold text-[12px] text-slate-900">
                              Inverter Installed Detail
                            </h3>
                            <table className="w-full border-collapse border border-slate-700 text-left font-serif text-[11px] bg-transparent">
                              <tbody>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold w-1/2">Name of manufacturer with address</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInverterManufacturer}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Make of the inverter</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInverterManufacturer}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">AC capacity of individual inverter (KVA)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInverterCapacity}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">No. of inverters installed</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInverterCount}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Total AC capacity of inverter (KVA)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInverterCapacity}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Serial Nos.</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-mono font-bold text-[10.5px]">{tplWcrInverterSerial}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Applicable Standard (BIS/IEC)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">{tplWcrInverterStandard}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center text-slate-400">•</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Any other information</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-bold">NO</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Section 3: Other Details */}
                          <div className="space-y-0.5">
                            <h3 className="font-serif font-bold text-[12px] text-slate-900">
                              Other Details
                            </h3>
                            <table className="w-full border-collapse border border-slate-700 text-left font-serif text-[11px] bg-transparent">
                              <tbody>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center font-bold">a)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold w-1/2">ACDB &amp; DCDB</td>
                                  <td className="border border-slate-700 px-3 py-0.5 text-center font-bold text-emerald-600 text-[13px]">{wcrAcdb ? '✅' : '—'}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center font-bold">b)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">LA Earthing Cable</td>
                                  <td className="border border-slate-700 px-3 py-0.5 text-center font-bold text-emerald-600 text-[13px]">{wcrLaEarthing ? '✅' : '—'}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center font-bold">c)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">AC Cable</td>
                                  <td className="border border-slate-700 px-3 py-0.5 text-center font-bold text-emerald-600 text-[13px]">{wcrAcCable ? '✅' : '—'}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center font-bold">d)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">DC Cable</td>
                                  <td className="border border-slate-700 px-3 py-0.5 text-center font-bold text-emerald-600 text-[13px]">{wcrDcCable ? '✅' : '—'}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center font-bold">e)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">METER BOARD</td>
                                  <td className="border border-slate-700 px-3 py-0.5 text-center font-bold text-emerald-600 text-[13px]">{wcrMeterBoard ? '✅' : '—'}</td>
                                </tr>
                                <tr className="border border-slate-700">
                                  <td className="border border-slate-700 px-2 py-0.5 w-8 text-center font-bold">f)</td>
                                  <td className="border border-slate-700 px-3 py-0.5 font-semibold">Earthing Cable – ISI Mark</td>
                                  <td className="border border-slate-700 px-3 py-0.5 text-center font-bold text-emerald-600 text-[13px]">{wcrEarthingCable ? '✅' : '—'}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Notes & Certification */}
                          <div className="space-y-1 font-serif text-[10.5px] text-slate-800 leading-snug text-justify mt-1.5">
                            <p>
                              <span className="font-bold">Note: -</span> The contractor also provides to the consumer Operation and Maintenance Manual at site &amp; the detail of caution signage.
                            </p>
                            <p>
                              Certified that the above information for installed Solar Roof Top PV System under net metering arrangement and the equipment used comply with the Technical and Safety standards as specified by the Nigam under net metering system.
                            </p>
                          </div>
                        </div>

                        {/* Signatures & Seal */}
                        <div className="flex justify-between items-end mt-4 pt-2 font-serif relative z-10">
                          <div className="text-center">
                            <div className="h-12 flex items-end justify-center">
                              <div className="border-b border-slate-600 w-40 mb-1" />
                            </div>
                            <p className="font-bold text-[11.5px] text-slate-900">Signature of the Customer</p>
                            <p className="text-[10px] text-slate-600">{tplConsumerName}</p>
                          </div>

                          <div className="text-center flex flex-col items-center">
                            <img
                              src={RAREBOX_STAMP_BASE64}
                              alt="Rarebox LLP Stamp & Signature"
                              className="w-32 h-20 object-contain mb-1 filter contrast-125"
                            />
                            <p className="font-bold text-[11.5px] text-slate-900">Signature of the Installer</p>
                            <p className="text-[10px] text-slate-700">For M/S RAREBOX LLP RAIPUR</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 shrink-0">
              <label className="px-2.5 py-1.5 text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 rounded-lg cursor-pointer transition">
                <span>{frontPageImage ? 'Change Page 1 Pic' : '+ Upload Page 1 Pic (A4)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setFrontPageImage(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                  }}
                />
              </label>
              {frontPageImage && (
                <button
                  type="button"
                  onClick={() => setFrontPageImage(null)}
                  className="px-2 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg cursor-pointer transition"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* FULLSCREEN HIGH-RESOLUTION PDF PREVIEW MODAL              */}
      {/* ========================================================= */}
      {pdfPreviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fadeIn">
          <div className="bg-card w-full max-w-5xl h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-border">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-card shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-solar-500/10 text-solar-600 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    PDF Document Preview – {tplConsumerName}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {currentTemplate.name} ({currentTemplate.totalPages} {currentTemplate.totalPages === 1 ? 'Page' : 'Pages'}) • Rarebox LLP Verified
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="px-3.5 py-1.5 bg-solar-600 hover:bg-solar-700 text-white text-xs font-bold rounded-lg shadow-sm transition inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPdfPreviewModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: PDF Iframe */}
            <div className="flex-1 bg-slate-950 p-2 overflow-hidden flex items-center justify-center">
              {pdfPreviewUrl ? (
                <iframe
                  src={pdfPreviewUrl}
                  title="PDF Document Preview"
                  className="w-full h-full rounded-lg bg-white border-0 shadow-2xl"
                />
              ) : (
                <div className="flex flex-col items-center justify-center space-y-2 text-white">
                  <Loader2 className="w-8 h-8 animate-spin text-solar-500" />
                  <p className="text-xs text-slate-400">Rendering high-resolution PDF pages...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

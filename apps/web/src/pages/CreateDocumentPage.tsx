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


const RareboxLetterhead: React.FC<{ bleedPx?: number }> = ({ bleedPx = 0 }) => (
  <div className="relative z-10 w-full mb-2.5">
    <div className="flex items-center gap-4 pb-1.5">
      <img
        src={RAREBOX_LOGO_BASE64}
        alt="Rarebox Solar Logo"
        className="w-[108px] h-[108px] object-contain shrink-0"
      />
      <div
        className="text-center flex-1 min-w-0 pr-8"
        style={{ fontFamily: '"Times New Roman", Times, serif' }}
      >
        <h1 className="text-[44px] leading-none font-normal tracking-wide mb-2 whitespace-nowrap">
          <span className="text-[#e00000]">RAREBOX</span>{' '}
          <span className="text-[#004b93]">LLP</span>
        </h1>
        <p className="text-[13px] font-bold text-slate-900 leading-snug">
          Mahadev Ghat Road, Ashwani Nagar, Raipur (C.G.)
        </p>
        <p className="text-[13px] font-bold text-slate-900 leading-snug">
          GSTIN: 22ABEFR6253M1ZZ Mo. No. 9630131550
        </p>
      </div>
    </div>
    <div
      style={{
        height: '1px',
        backgroundColor: '#4f81bd',
        marginLeft: bleedPx ? `-${bleedPx}px` : undefined,
        marginRight: bleedPx ? `-${bleedPx}px` : undefined
      }}
    />
  </div>
);

const CspdclLogo: React.FC = () => (
  <div className="border border-slate-400 bg-white px-2.5 py-1.5 flex flex-col items-center justify-center shrink-0 w-[148px]">
    <svg viewBox="0 0 180 42" width="128" height="28" className="w-[128px] h-[28px]" aria-label="CSPDCL Logo">
      <text
        x="2"
        y="34"
        fill="#0f2b5c"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="900"
        fontSize="36"
        letterSpacing="1"
      >
        C
      </text>
      <polygon points="44,3 31,23 41,23 35,40 53,18 42,18" fill="#d9251c" />
      <text
        x="55"
        y="34"
        fill="#0f2b5c"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="900"
        fontSize="36"
        letterSpacing="2"
      >
        PDCL
      </text>
    </svg>
    <span className="text-[6.2px] font-bold text-[#c02626] tracking-tight leading-none whitespace-nowrap mt-0.5">
      छत्तीसगढ़ स्टेट पॉवर डिस्ट्रीब्यूशन कंपनी लिमिटेड
    </span>
  </div>
);

const HollowCheckIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    width="17"
    height="17"
    className="w-[17px] h-[17px] mx-auto block"
    fill="none"
    stroke="#111827"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-label="Yes"
  >
    <path d="M4 13l4.5 4.5L20 6l-2-2-9.5 9.5L6 11l-2 2z" />
  </svg>
);

const WcrGridRow: React.FC<{
  index: string;
  label: string;
  value: React.ReactNode;
  valueBold?: boolean;
  valueUnderline?: boolean;
  centerValue?: boolean;
}> = ({ index, label, value, valueBold, valueUnderline, centerValue }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: '42px 54% 1fr',
      width: '100%',
      boxSizing: 'border-box'
    }}
  >
    <div
      style={{
        borderRight: '1px solid #000',
        borderBottom: '1px solid #000',
        padding: '2px 8px 3px 4px',
        minHeight: '26px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        fontSize: '14px',
        lineHeight: '1.15',
        boxSizing: 'border-box'
      }}
    >
      {index}
    </div>
    <div
      style={{
        borderRight: '1px solid #000',
        borderBottom: '1px solid #000',
        padding: '2px 8px 3px 9px',
        minHeight: '26px',
        display: 'flex',
        alignItems: 'center',
        fontSize: '14px',
        lineHeight: '1.15',
        boxSizing: 'border-box'
      }}
    >
      <span>{label}</span>
    </div>
    <div
      style={{
        borderRight: '1px solid #000',
        borderBottom: '1px solid #000',
        padding: '2px 9px 3px 9px',
        minHeight: '26px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: centerValue ? 'center' : 'flex-start',
        fontSize: '14px',
        lineHeight: '1.15',
        boxSizing: 'border-box',
        wordBreak: 'break-word'
      }}
      className={valueBold ? 'font-bold' : ''}
    >
      {valueUnderline ? (
        <span style={{ borderBottom: '1.2px solid #000', paddingBottom: '0.5px', lineHeight: '1.12' }}>
          {value}
        </span>
      ) : (
        <span>{value}</span>
      )}
    </div>
  </div>
);

const RareboxWatermark: React.FC<{ offsetTopPx?: number }> = ({ offsetTopPx = 0 }) => (
  <div
    className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.14] z-0 select-none"
    style={offsetTopPx ? { paddingTop: `${offsetTopPx}px` } : undefined}
  >
    <img
      src={RAREBOX_WATERMARK_BASE64}
      alt="Watermark"
      className="w-[460px] h-[460px] object-contain"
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
    desc: 'Annexure 2 – Consumer & Vendor 5-year execution & comprehensive maintenance agreement (3 Pages).',
    badge: 'SOLAR AGGREMENT',
    pdfFilePrefix: 'SOLAR_AGGREMENT',
    totalPages: 3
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
    desc: 'Statutory Power Purchase Agreement with CSPDCL for RTS Plants with Witnesses (4 Pages).',
    badge: 'Power_Purchase_Agreement',
    pdfFilePrefix: 'Power_Purchase_Agreement',
    totalPages: 4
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
    setTplApplicationNo((selectedCustomer as any).bpNumber || selectedCustomer.customerCode || '');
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
        fitSinglePage: isSinglePageTemplate,
        hideFooterStamp: true,
        foreignObjectRendering: true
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
        fitSinglePage: isSinglePageTemplate,
        hideFooterStamp: true,
        foreignObjectRendering: true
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
        fitSinglePage: isSinglePageTemplate,
        hideFooterStamp: true,
        foreignObjectRendering: true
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
                  {/* TEMPLATE 1: SOLAR AGREEMENT / ANNEXURE 2 (3 PAGES)    */}
                  {/* Matches original Annexure 2 PDF page-for-page         */}
                  {/* ===================================================== */}
                  {isSolarAgreement && (() => {
                    const pOffset = frontPageImage ? 1 : 0;
                    const totalSheetCount = 3 + pOffset;
                    const pageStyle: React.CSSProperties = {
                      width: '794px',
                      minHeight: '1123px',
                      boxSizing: 'border-box',
                      fontFamily: '"Times New Roman", Times, serif',
                      fontSize: '13.5px',
                      lineHeight: '1.46',
                      color: '#000000'
                    };
                    return (
                    <>
                      {/* PAGE 1 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>SOLAR AGREEMENT — Page {1 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {1 + pOffset}
                        </span>
                      </div>

                      {/* PAGE 1 CONTENT SHEET */}
                      <div
                        data-pdf-page={String(1 + pOffset)}
                        style={pageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[68px] pt-[56px] pb-[44px] relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-2.5 text-justify">
                          <h2 className="text-center font-bold text-[19px] text-black pb-1">
                            Annexure 2
                          </h2>
                          <p>
                            Agreement between Consumer &amp; Vendor for installation of grid connected rooftop solar (RTS) project under PM – Surya Ghar Muft Bijli Yojana This agreement is executed on{' '}
                            <span className="inline-block border-b border-black min-w-[140px] text-center">
                              {tplAgreementDate || ''}
                            </span>{' '}
                            for design, supply, installation, commissioning and 5-year comprehensive maintenance of RTS project/system along with warranty under PM Surya Ghar Muft Bijli Yojana
                          </p>

                          <p className="text-center font-bold text-[17px] py-0.5">Between</p>

                          <p>
                            <strong className="underline">{tplConsumerNumber}</strong>{' '}
                            Name of Consumer having address{' '}
                            <strong className="underline">
                              {tplConsumerName}
                              {tplParentage ? `, at ${tplParentage}` : ''} {tplAddress}, District: {tplDistrict}, State: {tplState}.
                            </strong>{' '}
                            hereinafter referred to as first Party i.e./consumer/ consumer/purchaser/owner of system).
                          </p>

                          <p className="text-center font-bold text-[17px] py-0.5">And</p>

                          <p>
                            <strong>{tplVendorName}</strong>, having registered office at{' '}
                            <strong>{tplVendorOffice}</strong> (hereinafter referred to as second Party i.e. Vendor/ contractor/System Integrator).
                          </p>

                          <p className="text-center font-bold text-[17px] py-0.5">Whereas</p>

                          <p>
                            First Party wishes to install a Grid Connected Rooftop Solar Plant on the rooftop of the residential building of the Consumer under PM Surya Ghar Muft Bijli Yojana.
                          </p>

                          <p className="text-center font-bold text-[17px] py-0.5">And whereas</p>

                          <p>
                            Second Party has verified availability of appropriate roof and found it feasible to install a Grid Connected Roof Top Solar plant and that the second party is willing to design, supply, install, test, commission and carry out Operation &amp; Maintenance of the Rooftop Solar plant for 5year period on this day, the First Party and Second Party agree to the following:
                          </p>

                          <p className="font-bold underline pt-1">
                            The First Party here by under takes to perform the following activities:
                          </p>
                          <ol className="list-decimal pl-10 space-y-1 text-justify">
                            <li>Submission of online application at National Portal for installation of RTS project/system, Submission of application for net-metering and system inspection and upload of the relevant documents on the National Portal of the scheme</li>
                            <li>Provide secure storage of the material of the RTS plant delivered at the premises till handover of the system.</li>
                            <li>Provide access to the Roof Top during installation of the plant, operation &amp; maintenance, testing of the plant and equipment and for meter reading from solar meter, inverter etc.</li>
                            <li>Provide electricity during plant installation and water for cleaning of the panels.</li>
                            <li>Report any malfunctioning of the plant to the Vendor during the warranty period.</li>
                            <li>Pay the amount as per the payment schedule as mutually agreed with the vendor, including any additional amount to the second party for any additional work /customization required depending upon the building condition</li>
                          </ol>

                          <p className="font-bold underline pt-1">
                            The Second Party hereby under takes to perform the following activities:
                          </p>
                          <ol className="list-decimal pl-10 space-y-1 text-justify">
                            <li>The Vendor must follow all the standards and safety guidelines prescribed under state regulations and technical standards prescribed by MNRE for RTS projects, failing which the vendor is liable for blacklisting from participation in the govt. project/ scheme and other penal actions in accordance with the law. The responsibility of supply, installation and commissioning of the rooftop solar project/system in complete compliance with MNRE scheme guidelines lies with the Vendor.</li>
                            <li><strong>Site Survey:</strong> Site visit, survey and development of detailed project report for installation of RTS</li>
                          </ol>
                        </div>

                        <div className="pt-5 flex items-center text-[15px] text-black">
                          <span className="flex-1 text-center pl-6">Guide lines for PM-Surya Ghar: Muft Bijli Yojana</span>
                          <span className="w-6 text-right text-[13px]">1</span>
                        </div>
                      </div>

                      {/* PAGE 2 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>SOLAR AGREEMENT — Page {2 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {2 + pOffset}
                        </span>
                      </div>

                      {/* PAGE 2 CONTENT SHEET */}
                      <div
                        data-pdf-page={String(2 + pOffset)}
                        style={pageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[68px] pt-[56px] pb-[44px] relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-1.5 text-justify">
                          <p className="pl-10">
                            system. This also includes feasibility study of roof, strength of roof and shadow free area. If any additional work or customization is involved for the plant installation as per site condition and requirement of the consumer building, the Vendor shall prepare an estimate and can raise separate invoice including GST in addition to the amount towards standard plant cost. The consumer shall pay the amount for such additional work directly to the Vendor.
                          </p>
                          <ol start={3} className="list-decimal pl-10 space-y-1 text-justify">
                            <li><strong>Design &amp; Engineering:</strong> Design of plant along with drawings and selection of components as per standard provided by the DISCOM/SERC/MNRE for best performance and safety of the plant.</li>
                            <li><strong>Module and Inverter:</strong> The solar modules, including the solar cells, should be manufactured in India. Both the solar modules and inverters shall conform to the relevant standards and specifications prescribed by MNRE. Any other requirement, viz. star labelling (solar modules), quality control orders and standards &amp; labelling (inverters) etc., shall also be complied.</li>
                            <li><strong>Procurement &amp; Supply:</strong> Procurement of complete system as per BIS/IS/IEC standard (whatever applicable) &amp; safety guidelines for installation of rooftop solar plants. The supplied materials should comply with all MNRE standards for release of subsidy.</li>
                            <li><strong>Installation &amp; Civil work:</strong> Complete civil work, structure work and electrical work (including drawings) following all the safety and relevant BIS standards.</li>
                            <li><strong>Documentation (Technical Catalogues/Warranty Certificates/BIS certificates/other test reports etc):</strong> All such documents shall be provided to the consumer for online uploading and submission of technical specifications, IEC/BIS report, Sr. Nos, Warranty card of Solar Panel &amp; Inverter, Layout &amp; Electrical SLD, Structure Design and Drawing, Cable and other detailed documents.</li>
                            <li><strong>Project completion report (PCR):</strong> Assisting the consumer in filling and uploading of signed documents (Consumer &amp; Vendor) on the national portal.</li>
                            <li><strong>Warranty:</strong> System warranty certificates should be provided to the consumer. The complete system should be warranted for 5 years from the date of commissioning by DISCOM. Individual component warranty documents provided by the manufacturer shall be provided to the consumer and all possible assistance should be extended to the consumer for claiming the warranty from the manufacturer.</li>
                            <li><strong>NET Meter &amp; Grid Connectivity:</strong> Net meter supply/procurement, testing and approvals shall be in the scope of vendor. Grid connection of the plant shall be in the scope of the vendor.</li>
                            <li><strong>Testing and Commissioning:</strong> The vendor shall be present at the time of testing and commissioning by the DISCOM.</li>
                            <li><strong>Operation &amp; Maintenance:</strong> Five (5) years Comprehensive Operation and Maintenance including overhauling, wear and tear and regular checking of healthiness of system at proper interval shall be in the scope of vendor. The vendor shall also educate the consumer on best practices for cleaning of the modules and system maintenance.</li>
                            <li><strong>Insurance:</strong> Any insurance cost pertaining to material transfer/storage before commissioning of the system shall be in the scope of the vendor.</li>
                            <li><strong>Applicable Standard:</strong> The system must meet the technical standards and specifications notified by MNRE. The vendor is solely responsible to supply component and service which meets the technical standards and specification prescribed by MNRE and State DISCOMs.</li>
                            <li><strong>Project/system cost &amp; payment terms:</strong> The cost of the plant and payment schedule should be mutually discussed and decided between the vendor and consumer. The consumer may opt for milestone-based payment to the vendor and the same shall be included in the agreement.</li>
                            <li><strong>Dispute:</strong> In-case of any dispute between consumer and vendor (in supply/installation/ maintenance of system or payment terms), both parties must settle the same mutually or as per law. MNRE/DISCOM shall not be liable for, and would not be a party to any dispute arising</li>
                          </ol>
                        </div>

                        <div className="pt-5 flex items-center text-[15px] text-black">
                          <span className="flex-1 text-center pl-6">Guide lines for PM-Surya Ghar: Muft Bijli Yojana</span>
                          <span className="w-6 text-right text-[13px]">2</span>
                        </div>
                      </div>

                      {/* PAGE 3 HEADER BADGE */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>SOLAR AGREEMENT — Page {3 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {3 + pOffset}
                        </span>
                      </div>

                      {/* PAGE 3 CONTENT SHEET */}
                      <div
                        data-pdf-page={String(3 + pOffset)}
                        style={pageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[68px] pt-[56px] pb-[44px] relative flex flex-col justify-between shrink-0 mx-auto"
                      >
                        <div className="space-y-4">
                          <div className="space-y-1.5 text-justify">
                            <p className="pl-10">between vendor and consumer.</p>
                            <ol start={17} className="list-decimal pl-10 space-y-1.5 text-justify">
                              <li><strong>Subsidy / Project Related Documents:</strong> Vendor must provide all the documents to consumer and help in uploading the same to National Portal for smooth release of subsidy.</li>
                              <li><strong>Performance of Plant:</strong> The Performance Ratio (PR) of Plant must be 75% at the time of commissioning of the project by DISCOM or its authorized agency. Vendor must provide (returnable basis) radiation sensor with valid calibration certificate of any NABL / International laboratory at the time of commissioning / testing of the plant. Vendor must maintain the PR of the plant till warranty of project i.e. 5 years from the date of commissioning.</li>
                              <li><strong>Mutually Agreed Terms of Payment …</strong></li>
                            </ol>

                            <div className="pt-2 space-y-1 pl-4">
                              <p>Applicant shall pay the total cost to the Vendor as under:</p>
                              <p className="pl-4">i. &nbsp;{tplAdvancePercent} {tplAdvanceDesc}</p>
                              <p className="pl-4">ii. {tplMilestonePercent} {tplMilestoneDesc}</p>
                              <p className="pl-4">iii. {tplFinalPercent} {tplFinalDesc}</p>
                            </div>
                          </div>

                          {/* Signatures & Seal (Exact Side-by-Side Layout Matching Original PDF) */}
                          <div className="pt-14 grid grid-cols-2 gap-10 items-start">
                            <div className="pt-[102px] space-y-0.5 text-[14px] leading-snug">
                              <p className="font-bold">Signature of First Party</p>
                              <p>Name: <strong className="uppercase">{tplConsumerName}</strong></p>
                              <p>
                                Address:{' '}
                                <strong className="underline uppercase">
                                  {tplParentage ? `${tplParentage} ` : ''}
                                  {tplAddress}
                                </strong>
                              </p>
                              <p>District: {tplDistrict}</p>
                              <p>State: {tplState}.</p>
                            </div>

                            <div className="pl-10 space-y-0.5 text-[14px] leading-snug">
                              <img
                                src={RAREBOX_STAMP_BASE64}
                                alt="Rarebox LLP Stamp & Signature"
                                className="w-[100px] h-[100px] object-contain filter contrast-125 mb-1 ml-2"
                              />
                              <p className="font-bold">Signature of Second Party</p>
                              <p>Name: {tplVendorSignatory}</p>
                              <p>Address: Ashwini Nagar, Raipur</p>
                              <p>District: Raipur</p>
                              <p>State: Chhattisgarh</p>
                            </div>
                          </div>

                          <p className="pt-16 text-[14.5px] leading-snug text-black">
                            Disclaimer: This agreement is between vendor and consumer and any dispute related to the same shall not involve any third party including MNRE and Distribution Utilities
                          </p>
                        </div>

                        <div className="pt-5 flex items-center text-[15px] text-black">
                          <span className="flex-1 text-center pl-6">Guide lines for PM-Surya Ghar: Muft Bijli Yojana</span>
                          <span className="w-6 text-right text-[13px]">3</span>
                        </div>
                      </div>
                    </>
                    );
                  })()}

                  {/* ===================================================== */}
                  {/* TEMPLATE 2: COVER LETTER (1 PAGE)                     */}
                  {/* Matches original COVER LETTER PDF pixel-for-pixel     */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'GRID_CONNECTIVITY_APP' && (() => {
                    const pOffset = frontPageImage ? 1 : 0;
                    return (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>COVER LETTER — Page {1 + pOffset} of {1 + pOffset}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page={String(1 + pOffset)}
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif',
                          color: '#000000'
                        }}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[54px] pt-[18px] pb-[48px] relative flex flex-col justify-start shrink-0 mx-auto"
                      >
                        <RareboxWatermark />

                        <div className="relative z-10">
                          <RareboxLetterhead bleedPx={54} />

                          {/* Date top-right (plain matching original PDF) */}
                          <div className="flex justify-end text-[15px] mt-1 mb-6">
                            <span>
                              Date{' '}
                              <span className="inline-block min-w-[100px] text-center">
                                {tplAgreementDate || '………………'}
                              </span>
                            </span>
                          </div>

                          {/* Addressed To CSPDCL */}
                          <div className="text-[15.5px] leading-[1.4] mb-6 pl-4">
                            <p>To,</p>
                            <p className="pl-12 mt-4">Sub Division AE</p>
                            <p className="pl-12">C S P D C L</p>
                            <p className="pl-12 font-bold underline">
                              Sub Division AE {tplDiscomSubDivAE.startsWith('Sub. Div.') ? tplDiscomSubDivAE : `Sub. Div. ${tplDiscomSubDivAE}`}
                            </p>
                          </div>

                          {/* Subject Line */}
                          <p className="text-[15.5px] font-bold mb-6 pl-4">
                            Subject: Application for Grid Connectivity Rooftop {tplCapacityKwp} KW SP Solar Power plant.
                          </p>

                          {/* Body Text */}
                          <div className="text-[15.5px] leading-[2.0] pl-4 pr-2">
                            <p className="mb-1">Respected Sir,</p>
                            <p className="text-justify" style={{ textIndent: '64px' }}>
                              We would like to inform you that installed{' '}
                              <strong className="underline">{tplCapacityKwp} KW</strong> Grid Connected Solar Power Plant at home building Roof Top to{' '}
                              <strong className="underline">{tplConsumerName}</strong>, at{' '}
                              <strong className="underline">{tplAddress}, District: {tplDistrict}</strong>, State: {tplState}. Details of Roof Top SPV to be installed in as under:
                            </p>

                            <div className="mt-7 mb-7 text-[15px] leading-[1.35]">
                              <p>
                                Name- &nbsp;<strong>{tplConsumerName}</strong>
                              </p>
                              <p>
                                Address – <strong>{tplAddress}</strong>
                              </p>
                              <p className="underline">
                                District: {tplDistrict}, State: {tplState}.
                              </p>
                              <p>
                                <strong className="underline">MOB – {tplMobile}</strong>
                              </p>
                              <p>
                                <strong className="underline">BP- {tplConsumerNumber}</strong>
                              </p>
                            </div>

                            <p className="text-justify">
                              We are submitting all required documents, certificates, etc related to our SPV. We request you to permit us to connect to the Grid (LV Connection).
                            </p>

                            <p className="text-center mt-8">Thanking You,</p>
                          </div>

                          {/* Authorized Signatory with Official Rarebox Stamp */}
                          <div className="flex justify-end mt-6 pr-6">
                            <div className="flex flex-col items-start text-[15px] leading-[1.6]">
                              <img
                                src={RAREBOX_STAMP_BASE64}
                                alt="Rarebox LLP Stamp & Signature"
                                className="w-[128px] h-[128px] object-contain filter contrast-125 -ml-2"
                              />
                              <p className="font-bold">For, RAREBOX LLP</p>
                              <p>Authorized Signatory</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                    );
                  })()}

                  {/* ===================================================== */}
                  {/* TEMPLATE 3: ANNEXURE - A DCR UNDERTAKING (1 PAGE)     */}
                  {/* Matches original Declaration_for_DCR-Annexure A PDF   */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'ANNEXURE_A_DCR' && (() => {
                    const pOffset = frontPageImage ? 1 : 0;
                    const useThreePerRow = tplDcrSerials.length > 6;
                    const serialRows = useThreePerRow
                      ? Array.from({ length: Math.ceil(tplDcrSerials.length / 3) }).map((_, r) => [
                          tplDcrSerials[r * 3] || '',
                          tplDcrSerials[r * 3 + 1] || '',
                          tplDcrSerials[r * 3 + 2] || ''
                        ])
                      : Array.from({ length: Math.max(3, Math.ceil(tplDcrSerials.length / 2)) }).map((_, r) => [
                          tplDcrSerials[r * 2] || '',
                          tplDcrSerials[r * 2 + 1] || '',
                          ''
                        ]);
                    return (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>ANNEXURE - A — Page {1 + pOffset} of {1 + pOffset}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page={String(1 + pOffset)}
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif',
                          color: '#000000'
                        }}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[76px] pt-[68px] pb-[56px] relative flex flex-col justify-start shrink-0 mx-auto text-[15px] leading-[1.45]"
                      >
                        <div className="text-center mb-5">
                          <h2 className="text-[22px] font-bold text-black mb-2">
                            <span style={{ borderBottom: '1.8px solid #000', paddingBottom: '2px', display: 'inline-block' }}>
                              Annexure -A
                            </span>
                          </h2>
                          <h3 className="text-[15.5px] font-bold text-black leading-snug">
                            Undertaking/Self- Declaration for Domestic Content Requirement fulfillment
                          </h3>
                          <p className="text-[15.5px] font-bold text-black">(On a plain Paper)</p>
                        </div>

                        <p className="text-justify mb-4">
                          1. &nbsp;&nbsp;&nbsp;&nbsp;This is to certify that <strong>{tplVendorName || 'M/S RAREBOX LLP RAIPUR'}</strong> has installed{' '}
                          <strong className="underline">{tplCapacityKwp || '3'} KW</strong> Grid Connected Rooftop Solar Plant for{' '}
                          <strong className="underline">{tplConsumerName || 'SHRI GYAN CHAND JAISWAL'}</strong>, at{' '}
                          <strong className="underline">{tplAddress || 'SHANTI VIHAR COLONY, DANGANIA'}</strong>, District: {tplDistrict || 'Raipur'}, State: {tplState || 'Chhattisgarh'}. Under application number{' '}
                          <strong className="underline">{tplApplicationNo || 'NP-CGSPD26-11760274 / 06-05-2026'}</strong> under CSPDCL.
                        </p>

                        <p className="text-justify mb-3">
                          2. &nbsp;&nbsp;&nbsp;&nbsp;It is hereby undertaken that the PV modules installed for the above-mentioned project are domestically manufactured using domestic manufactured solar cells. The details of installed PV Modules are follows:
                        </p>

                        <div className="text-[15.5px] leading-[1.5]">
                          <p>
                            <strong>PV Module Capacity:</strong>{' '}
                            <strong className="underline">{tplDcrCapacityWp || '620 Wp'}</strong>
                          </p>
                          <p className="pl-6">
                            1. Number of PV Modules:{' '}
                            <strong className="underline">{tplDcrModuleCount || '05 No’s'}</strong>
                          </p>
                          <p className="pl-6 mb-1">2. Sr. No of Solar PV Module:</p>
                        </div>

                        {/* Exact 3-column thin black-bordered grid (CSS Grid avoids html2canvas table border slicing) */}
                        <div className="pl-20 pr-2 mb-5">
                          <div
                            style={{
                              borderTop: '1px solid #000',
                              borderLeft: '1px solid #000',
                              boxSizing: 'border-box'
                            }}
                          >
                            {serialRows.map((row, rowIdx) => (
                              <div
                                key={rowIdx}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(3, 1fr)',
                                  width: '100%'
                                }}
                              >
                                {row.map((val, colIdx) => (
                                  <div
                                    key={colIdx}
                                    style={{
                                      borderRight: '1px solid #000',
                                      borderBottom: '1px solid #000',
                                      minHeight: '28px',
                                      padding: '4px 8px 6px 8px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '14px',
                                      lineHeight: '1.2',
                                      boxSizing: 'border-box'
                                    }}
                                  >
                                    {val}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pl-6 space-y-0.5 text-[15.5px] mb-3">
                          <p>3. &nbsp;PV Module Make: &nbsp;<strong>{tplDcrModuleMake || 'Adani Solar'}</strong></p>
                          <p>4. &nbsp;Cell manufacturer’s name: <strong>{tplDcrCellManufacturer || 'Mundra Solar PV Limited'}</strong></p>
                        </div>

                        <p className="text-justify mb-1 pl-2">
                          3.The above undertaking is based on the certificate issued by PV Module manufacturer/supplier while supplying the above mentioned order.
                        </p>

                        <p className="text-justify mb-10 pl-2">
                          4.I, <strong>{tplVendorSignatory || 'SAMEER SAHU'}</strong> on behalf of{' '}
                          <strong className="underline">{tplVendorName || 'M/S RAREBOX LLP RAIPUR'}</strong> further declare that the information given above is true and correct and nothing has been concealed therein. If anything is found incorrect at any stage, then REC/ MNRE may take any appropriate action against my company for wrong declaration. Supporting documents and proof of the above information will be provided as and when requested by MNRE
                        </p>

                        {/* Signature & Official Seal on Right (matches original PDF exactly) */}
                        <div className="flex justify-end pr-4 mt-2">
                          <div className="text-[15px] leading-[1.45] w-[240px]">
                            <div className="flex justify-center mb-2">
                              <img
                                src={RAREBOX_STAMP_BASE64}
                                alt="Rarebox LLP Official Seal & Signature"
                                className="w-[116px] h-[116px] object-contain filter contrast-125"
                              />
                            </div>
                            <p className="mb-3">(Signature with official Seal)</p>
                            <p>For M/S RAREBOX LLP</p>
                            <p>Name: {tplVendorSignatory || 'SAMEER SAHU'}</p>
                            <p>Designation: {tplVendorDesignation || 'PROPRIETOR'}</p>
                            <p>Phone: {tplVendorPhone || '9630131550'}</p>
                            <p>Email: {tplVendorEmail || 'rareboxllp@gmail.com'}</p>
                          </div>
                        </div>
                      </div>
                    </>
                    );
                  })()}

                  {/* ===================================================== */}
                  {/* TEMPLATE 4: BANK LOAN DISBURSEMENT APPLICATION (HINDI) */}
                  {/* Matches original Letter For Bank PDF page 2           */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'BANK_LOAN_DISBURSEMENT' && (() => {
                    const pOffset = frontPageImage ? 1 : 0;
                    return (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>BANK LOAN DISBURSEMENT APPLICATION — Page {1 + pOffset} of {1 + pOffset}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page={String(1 + pOffset)}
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
                    );
                  })()}

                  {/* ===================================================== */}
                  {/* TEMPLATE 5: CSPDCL POWER PURCHASE AGREEMENT (4 PAGES) */}
                  {/* Matches original Power_Purchase_Agreement PDF exactly */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'CSPDCL_PPA_AGREEMENT' && (() => {
                    const pOffset = frontPageImage ? 1 : 0;
                    const totalSheetCount = 4 + pOffset;
                    const ppaPageStyle: React.CSSProperties = {
                      width: '794px',
                      minHeight: '1123px',
                      boxSizing: 'border-box',
                      fontFamily: '"Times New Roman", Times, serif',
                      fontSize: '14.5px',
                      lineHeight: '1.48',
                      color: '#000000'
                    };
                    const numericCap = String(tplCapacityKwp || '3').replace(/\.00$/, '').trim();
                    const formattedCap = numericCap.includes('.') ? numericCap : `${numericCap.padStart(2, '0')}.00`;
                    return (
                    <>
                      {/* PAGE 1 */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>POWER PURCHASE AGREEMENT — Page {1 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {1 + pOffset}
                        </span>
                      </div>
                      <div
                        data-pdf-page={String(1 + pOffset)}
                        style={ppaPageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[48px] pt-[46px] pb-[44px] relative flex flex-col justify-start shrink-0 mx-auto"
                      >
                        {/* Official CSPDCL Header */}
                        <div className="flex items-center gap-4 mb-5">
                          <CspdclLogo />
                          <div className="text-center flex-1 pr-4" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
                            <p className="text-[14px] font-bold text-black tracking-wide mb-2">
                              CHHATTISGARH STATE POWER DISTRIBUTION CO.LTD.
                            </p>
                            <p className="text-[11.5px] text-black leading-snug">
                              (A Government of Chhattisgarh Undertaking) (A Successor Company of CSEB)
                            </p>
                            <p className="text-[11.5px] text-black leading-snug">
                              CIN-U40108CT2003SGC015822,
                            </p>
                          </div>
                        </div>

                        <h2 className="text-center font-bold text-[18px] mb-4">
                          <span style={{ borderBottom: '1.6px solid #000', paddingBottom: '2px', display: 'inline-block' }}>
                            POWER PURCHASE AGREEMENT FOR RTS PLANTS
                          </span>
                        </h2>

                        <p className="text-justify mb-1">
                          This Power Purchase Agreement is made and entered into at{' '}
                          <span className="inline-block min-w-[140px]">……………………………</span> on the ……… day of ………. Two Thousand and Twenty Six between CHHATTISGARH STATE POWER DISTRIBUTION CO.LTD. RAIPUR (hereinafter referred to as CSPDCL/Licensee), a company incorporated under the provisions of the Companies Act, 2013, having its head office at Vidyut Sewa Bhawan, Dangania, Raipur – 492013, Chhattisgarh, India, which expression shall, unless repugnant to the subject, context or meaning thereof, be deemed to mean and include its successors, authorized representatives and permitted assigns of the
                        </p>

                        <p className="text-center font-bold">FIRST PART;</p>
                        <p className="text-center mb-3">And</p>

                        <p className="text-justify mb-2">
                          <strong className="underline">{tplConsumerNumber}</strong> having its premises at,{' '}
                          <strong className="underline">
                            {tplConsumerName}, at {tplAddress}, District: {tplDistrict}, State: {tplState}
                          </strong>
                          . herein after referred to the &apos;Prosumer&apos; as party on the
                        </p>

                        <p className="text-center font-bold mb-4">SECOND PART.</p>

                        <p className="text-justify mb-4">
                          The Chhattisgarh State Electricity Regulatory Commission (hereinafter referred to as “the Commission”)has notified Chhattisgarh State Electricity Regulatory Commission(Grid Interactive Distributed Renewable Energy Sources) Regulations, 2019 (hereinafter referred to as- “CSERC Distributed Solar energy Regulations 2019”) wherein modalities for purchase annual surplus energy(excess energy jested to CSPDCL’s distribution system by the RTS Plants having capacity 1kWp &amp; above after netting off) by distribution licensee and other related dispensations are suitably addressed. Also, as per provisions in the CSERC Distributed Solar energy Regulations 2019, power generated by such RTS Plants will also qualify for CSPDCL’s renewable purchase obligation.
                        </p>

                        <p className="text-justify mb-3">
                          Whereas Prosumer has set up <strong>{formattedCap} kWp</strong> Roof-Top Solar Power Plant at{' '}
                          <strong className="underline">
                            {tplConsumerName}, at {tplAddress}, District: {tplDistrict}, State: {tplState}
                          </strong>{' '}
                          . for their captive use whereas Prosumer has offered annual surplus solar power (excess energy injected to CSPDCL’s distribution system by the RTS Plants having capacity 1kWp &amp; above after netting off) for sale to the Licensee in accordance to CSERC Distributed Solar energy Regulations 2019, also the following Regulations and codes, as amended from time to time: -
                        </p>

                        <ul className="list-disc pl-8 space-y-2 mb-4">
                          <li>CEA’s (Technical Standards for connectivity of the Distributed Generating Resources) Regulations, 2013. POWER</li>
                          <li>Central Electricity Authority (Installation and Operation of Meters) Regulations, 2006</li>
                          <li>Central Electricity Authority (Measures relating to safety and electric supply) Regulations, 2010</li>
                          <li>Chhattisgarh State Electricity Grid Code, 2011</li>
                          <li>CSERC Supply Code, 2011</li>
                        </ul>

                        <p className="mb-2">NOW This agreement witnesses and the parties hereto have agreed as below:</p>
                        <p className="underline mb-2">Part 1: Definitions and interpretations</p>
                        <p className="mb-2">
                          In this Agreement, the following words and expressions shall have the respective meanings set for therein:
                        </p>
                        <ul className="list-disc pl-8">
                          <li className="text-justify">
                            “Grid Meter/Bidirectional Meter” or “GM” means import and export meter on the basis of which energy bills shall be raised by Distribution licensee;
                          </li>
                        </ul>
                      </div>

                      {/* PAGE 2 */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>POWER PURCHASE AGREEMENT — Page {2 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {2 + pOffset}
                        </span>
                      </div>
                      <div
                        data-pdf-page={String(2 + pOffset)}
                        style={ppaPageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[48px] pt-[52px] pb-[44px] relative flex flex-col justify-start shrink-0 mx-auto"
                      >
                        <ul className="list-disc pl-8 space-y-2 mb-3 text-justify">
                          <li>
                            “Solar Meter/Generating Meter” or “SM” means a meter for used for accounting and billing of electricity generated by the Rooftop PV Solar Power Generating Plant;
                          </li>
                          <li>
                            All other words and phrases shall have the same meaning as defined in the CSERC Distributed Solar Energy Regulations 2019.
                          </li>
                        </ul>

                        <div className="space-y-2.5 text-justify pl-2">
                          <p>1. &nbsp;Regulations, guidelines or terms and conditions of power purchase by the licensee from RTS Plants specified by the Commission from time to time shall be acceptable and binding on both the parties.</p>
                          <p>2. &nbsp;TARIFF: Rs.________________ per kWh for useful life of RTS plants. The tariff shall be governed by the modalities specified in related Regulations, guidelines or terms and conditions of power purchase by the licensee from RTS Plants specified by the Commission from time to time. The tariff for excess electricity at the end of settlement period shall be settled by the CSPDCL as per regulation 11(c) of Chhattisgarh State Electricity Regulatory Commission (Grid Interactive Distributed Renewable Energy Sources) Regulations, 2019 or its subsequent amendments notified by the Commission from time to time.</p>
                          <p>3. &nbsp;Payment of Dues: CSPDCL is obligated to make direct payment of dues into the bank account of Prosumer towards excess electricity, if any, at the end of settlement period by 15th May of ensuing financial year. The settlement of excess energy including dues, if any, shall be effected by the CSPDCL suomotu and the Prosumer shall not be required to approach the CSPDCL for this purpose. Provided, Bank account / NEFT details have been registered online in CSPDCL’s web portal by the Prosumer.</p>
                          <p>4. &nbsp;CSPDCL shall accept the power as per the useful life of the RTS PLANTS unless the prosumer ceases to be a consumer of the licensee or the RTS PLANTS is abandoned, whichever is earlier.</p>
                          <p>5. &nbsp;In case the prosumer leaves the system, excess electricity shall be considered as inadvertent injection and shall not be paid for by the licensee.</p>
                          <p>6. &nbsp;Any other generators operating in parallel to the RTS plants shall not be eligible for payment at the tariff as specified in Clause 2.</p>
                          <p>7. &nbsp;METERING</p>
                          <div className="pl-6 space-y-2">
                            <p>i. &nbsp;&nbsp;&nbsp;The Grid Meter (GM) and Solar meter shall be interface type as envisaged in the CEA metering regulations on “Installation and Operation of Meters“. These meters may also comply the Time of Day (TOD) requirements so as to accommodate this type of metering in future course of time.</p>
                            <p>ii. &nbsp;&nbsp;The specifications of the all Energy</p>
                            <p>iii. &nbsp;Meters shall be as approved by CSPDCL / CSPTCL.</p>
                            <p>iv. &nbsp;The meter shall be jointly tested and inspected and sealed on behalf of both the parties and shall not be interfered by either party except in the presence of the other party or its representatives.</p>
                          </div>
                          <p>8. &nbsp;Dispute Resolution: Both parties agree to resolve the dispute arising out of this agreement as per mechanism established under Section 42 of Electricity Act, 2003.</p>
                          <p>9. &nbsp;FORCE-MAJEURE AND OUTAGE: Any event which is beyond the control of the agencies involved which they could not foresee or with a reasonable amount of diligence could not have foreseen or which could not be prevented and which substantially affect the performance by either agency such as but not limited to:</p>
                          <div className="pl-6 space-y-2">
                            <p>i. &nbsp;&nbsp;&nbsp;Acts of God, natural phenomena, including but not limited to floods, droughts, earthquakes and epidemics.</p>
                            <p>ii. &nbsp;&nbsp;Acts of any Government domestic or foreign, including but not limited to war declared or undeclared, hostilities priorities, quarantines, embargoes;</p>
                            <p>iii. &nbsp;Riot or Civil Commotion</p>
                          </div>
                        </div>
                      </div>

                      {/* PAGE 3 */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>POWER PURCHASE AGREEMENT — Page {3 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {3 + pOffset}
                        </span>
                      </div>
                      <div
                        data-pdf-page={String(3 + pOffset)}
                        style={ppaPageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[48px] pt-[52px] pb-[44px] relative flex flex-col justify-start shrink-0 mx-auto"
                      >
                        <div className="space-y-3 text-justify pl-2">
                          <p className="pl-6">
                            iv. &nbsp;Grid’s failure not attributable to agencies involved. During force majeure period neither party shall be entitled for claiming compensation for damages in the event of force majeure.
                          </p>
                          <p>10. The Prosumer agrees that in case of a power outage on licensees’ system, Renewable Energy system will disconnect/ isolate automatically and his plant will not inject power into Licensee’s distribution system.</p>
                          <p>11. The Prosumer shall be under the obligation to regulate its power generation as per the directives given by the CSPDCL. This directive shall be given for maintaining the stability of the system. In case the Prosumer does not comply with the directives to regulate their generation, CSPDCL will be free to isolate their power supply to save their system from collapse and initiate other action as per the provision of State Electricity Grid Code, CERC regulation and provisions under Electricity act 2003. Also, SLDC/CSPDCL shall levy charges as per Commission’s relevant regulations.</p>
                          <p>12. CSPDCL will no way be responsible for paying compensation whatsoever on outages of Grid and failure of CSPDCL’s system.</p>
                          <p>13. The Prosumer agrees that the CSPDCL will not be responsible for any damage to Rooftop Solar Photovoltaic power plant resulting from parallel operation of the Grid and the CSPDCL shall not be liable to pay any compensation for such damages, if any.</p>
                          <p>14. DURATION: The agreement shall come into effect for all purposes from the date of commercial operation (COD) of the RTS plants and shall remain valid for their useful life from the date of COD. Notwithstanding anything contained in this PPA, this agreement shall be terminable during the currency period of the agreement by either party by serving one 14 month notice or on the specific direction from the Commission.</p>
                          <p>15. LOAD MANAGEMENT: The licensee shall endeavor to evacuate all the electricity offered by Prosumer as per this agreement. However, licensee may ask the Prosumer to temporarily curtail or stop its electricity export to grid when necessary on account</p>
                          <div className="pl-6 space-y-2">
                            <p>i. &nbsp;&nbsp;&nbsp;Inspection / repair / maintenance to its transmission network and associated equipment’s</p>
                            <p>ii. &nbsp;&nbsp;Safety of equipment of the licensee</p>
                            <p>iii. &nbsp;Force-majeure conditions. No compensation whatsoever shall be paid by the licensee due to non-evacuation of the power due to reasons stated above</p>
                            <p>iv. &nbsp;Grid’s failure not attributable to agencies involved. During force majeure period neither party shall be entitled for claiming compensation for damages in the event of force majeure.</p>
                          </div>
                          <p className="pt-2">16. Both CSPDCL and the Prosumer shall abide by the prevailing rules and regulation issued under the provision of the Act as amended from time to time.</p>
                          <p className="pt-5">
                            IN WITNESS WHEREOF parties through their respective duly authorized Officer/ representative have signed this agreement
                          </p>
                        </div>
                      </div>

                      {/* PAGE 4: WITNESSES & SIGNATURES */}
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400 pt-3">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>POWER PURCHASE AGREEMENT — Page {4 + pOffset} of {totalSheetCount}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          A4 Sheet {4 + pOffset}
                        </span>
                      </div>
                      <div
                        data-pdf-page={String(4 + pOffset)}
                        style={ppaPageStyle}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[48px] pt-[240px] pb-[44px] relative flex flex-col justify-start shrink-0 mx-auto"
                      >
                        <div className="grid grid-cols-2 gap-12 items-start">
                          <div className="space-y-12">
                            <p className="text-[15.5px]">WITNESSES (Consumer)</p>
                            <p className="text-[15px] tracking-widest">…………………………….</p>
                            <p className="text-[15px] tracking-widest">…………………………….</p>
                          </div>
                          <div className="space-y-8 pl-10">
                            <p className="text-[15.5px]">PROSUMER: -</p>
                            <p className="text-[15.5px] font-bold underline uppercase">
                              {tplConsumerName}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 items-start mt-28">
                          <div className="space-y-12">
                            <p className="text-[15.5px]">WITNESSES (CSPDCL)</p>
                            <p className="text-[15px] tracking-widest">…………………………….</p>
                            <p className="text-[15px] tracking-widest">…………………………….</p>
                          </div>
                          <div className="pl-10">
                            <p className="text-[15.5px]">CSPDCL Authority</p>
                          </div>
                        </div>
                      </div>
                    </>
                    );
                  })()}

                  {/* ===================================================== */}
                  {/* TEMPLATE 6: WORK COMPLETION REPORT (1 PAGE)           */}
                  {/* Matches original Work Completion Report PDF exactly   */}
                  {/* Uses CSS Grid rows so html2canvas NEVER cuts text     */}
                  {/* ===================================================== */}
                  {selectedTemplateId === 'WORK_COMPLETION_REPORT' && (() => {
                    const pOffset = frontPageImage ? 1 : 0;
                    const gridTableStyle: React.CSSProperties = {
                      width: '94%',
                      marginLeft: 'auto',
                      marginRight: 'auto',
                      borderTop: '1px solid #000',
                      borderLeft: '1px solid #000',
                      marginBottom: '8px',
                      boxSizing: 'border-box',
                      backgroundColor: 'transparent'
                    };
                    return (
                    <>
                      <div className="w-full flex items-center justify-between px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-solar-600" />
                          <span>WORK COMPLETION REPORT — Page {1 + pOffset} of {1 + pOffset}</span>
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-300/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono font-semibold">
                          1 Page A4 Formatted
                        </span>
                      </div>

                      <div
                        data-pdf-page={String(1 + pOffset)}
                        style={{
                          width: '794px',
                          minHeight: '1123px',
                          boxSizing: 'border-box',
                          fontFamily: '"Times New Roman", Times, serif',
                          color: '#000000'
                        }}
                        className="bg-white shadow-2xl border border-slate-300 rounded-lg px-[46px] pt-[12px] pb-[20px] relative flex flex-col justify-start shrink-0 mx-auto"
                      >
                        <RareboxWatermark offsetTopPx={90} />

                        <div className="relative z-10">
                          <RareboxLetterhead bleedPx={46} />

                          {/* Document Title */}
                          <h2 className="text-center text-[24px] font-bold text-black mt-0.5 mb-2.5">
                            <span style={{ borderBottom: '1.8px solid #000', paddingBottom: '1px', display: 'inline-block', lineHeight: '1.12' }}>
                              Work Completion Report
                            </span>
                          </h2>

                          {/* Applicant Particulars */}
                          <div className="text-[14.5px] leading-[1.32] font-bold pl-10 mb-2.5">
                            <p>Name of Applicant: &nbsp;{tplConsumerName}</p>
                            <p>Application Registration No.: - &nbsp;{tplApplicationNo}</p>
                            <p>BP No.: &nbsp;{tplConsumerNumber}</p>
                            <p>Mob. No.: &nbsp;{tplMobile}</p>
                          </div>

                          {/* 1. Solar PV System Module Detail */}
                          <h3 className="text-[15px] font-bold text-black pl-2 mb-1">
                            1. &nbsp;Solar PV System Module Detail
                          </h3>
                          <div style={gridTableStyle}>
                            <WcrGridRow index="a)" label="Name of manufacturer with address" value={tplWcrModuleManufacturer} valueBold />
                            <WcrGridRow index="b)" label="Capacity of each Module (Wp)" value={tplWcrModuleWattage} valueBold valueUnderline />
                            <WcrGridRow index="c)" label="No. of Modules" value={tplWcrModuleCount} valueBold valueUnderline />
                            <WcrGridRow index="d)" label="Total Capacity (kWp)" value={`${tplCapacityKwp} kw`} valueBold valueUnderline />
                            <WcrGridRow index="e)" label="Date of installation" value={tplWcrInstallDate} valueBold valueUnderline />
                            <WcrGridRow index="f)" label="Any other information" value="No" />
                          </div>

                          {/* 2. Inverter Installed Detail */}
                          <h3 className="text-[15px] font-bold text-black pl-2 mb-1">
                            2. &nbsp;Inverter Installed Detail
                          </h3>
                          <div style={gridTableStyle}>
                            <WcrGridRow index="a)" label="Name of manufacturer with address" value={tplWcrInverterManufacturer} valueBold />
                            <WcrGridRow index="b)" label="Make of the inverter" value={tplWcrInverterManufacturer} valueBold />
                            <WcrGridRow index="c)" label="AC capacity of individual inverter (KVA)" value={tplWcrInverterCapacity} valueBold />
                            <WcrGridRow index="d)" label="No. of inverters installed" value={tplWcrInverterCount} valueBold />
                            <WcrGridRow index="e)" label="Total AC capacity of inverter (KVA)" value={tplWcrInverterCapacity} valueBold />
                            <WcrGridRow index="f)" label="Serial Nos." value={tplWcrInverterSerial} valueBold valueUnderline />
                            <WcrGridRow index="g)" label="Applicable Standard (BIS/IEC)" value={tplWcrInverterStandard} valueBold />
                            <WcrGridRow index="h)" label="Any other information" value="NO" valueBold />
                          </div>

                          {/* 3. Other Details */}
                          <h3 className="text-[15px] font-bold text-black pl-2 mb-1">
                            3. Other Details
                          </h3>
                          <div style={gridTableStyle}>
                            <WcrGridRow index="a)" label="ACDB & DCDB" value={wcrAcdb ? <HollowCheckIcon /> : '—'} centerValue />
                            <WcrGridRow index="b)" label="LA Earthing Cable" value={wcrLaEarthing ? <HollowCheckIcon /> : '—'} centerValue />
                            <WcrGridRow index="c)" label="AC Cable" value={wcrAcCable ? <HollowCheckIcon /> : '—'} centerValue />
                            <WcrGridRow index="d)" label="DC Cable" value={wcrDcCable ? <HollowCheckIcon /> : '—'} centerValue />
                            <WcrGridRow index="e)" label="METER BOARD" value={wcrMeterBoard ? <HollowCheckIcon /> : '—'} centerValue />
                            <WcrGridRow index="f)" label="Earthing Cable – ISI Mark" value={wcrEarthingCable ? <HollowCheckIcon /> : '—'} centerValue />
                          </div>

                          {/* Note & Certification */}
                          <div className="pl-6 pr-4 space-y-1.5 text-[14px] leading-[1.3] mt-2">
                            <p className="font-bold text-[15px]">
                              Note: - The contractor also provides to the consumer Operation and Maintenance Manual at site &amp; the detail of caution signage.
                            </p>
                            <p className="text-justify">
                              Certified that the above information for installed Solar Roof Top PV System under net metering arrangement and the equipment used comply with the Technical andSafety standards as specified by the Nigam under net metering system.
                            </p>
                          </div>

                          {/* Signatures & Stamp (matching original PDF exactly) */}
                          <div className="flex justify-between items-end pl-6 pr-6 mt-2">
                            <p className="font-bold text-[15px] pb-1">Signature of the Customer</p>
                            <div className="flex flex-col items-center">
                              <img
                                src={RAREBOX_STAMP_BASE64}
                                alt="Rarebox LLP Stamp & Signature"
                                className="w-[100px] h-[100px] object-contain filter contrast-125 mb-1"
                              />
                              <p className="font-bold text-[15px]">Signature of the Installer</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                    );
                  })()}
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

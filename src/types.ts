export type YesNoValue = '' | 'হ্যাঁ' | 'না';

export interface OtherOrgLoanEntry {
  id: string;
  orgName: string;
  loanAmount: string;
  loanDate: string;
  installmentType: '' | 'সাপ্তাহিক' | 'মাসিক';
  loanBalance: string;
  loanStatus: '' | 'নিয়মিত' | 'অনিয়মিত';
}

export interface BranchInfo {
  orgName: string;
  branchName: string;
  branchCode: string;
  managerName: string;
  orgLogo?: string;
  updatedAt: string;
}

export interface CustomFieldDef {
  id: string;
  label: string;
  type: 'text' | 'number' | 'yesno' | 'date';
  enabled: boolean;
  createdAt: string;
}

export interface SamityEntry {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

export interface OfficerEntry {
  id: string;
  name: string;
  pin: string;
  createdAt: string;
}

export interface FieldSettings {
  disabledStandardFields: string[];
  customFields: CustomFieldDef[];
  samities?: SamityEntry[];
  officers?: OfficerEntry[];
}

export interface LoanVisitRecord {
  id: string;
  serialNo?: string;
  createdAt: string;
  updatedAt: string;
  approved: boolean;
  deleted?: boolean;

  // Header & Officer
  orgName: string;
  branchName: string;
  date: string;
  officerNamePin: string;

  // Samity & Client
  samityName: string;
  samityCode: string;
  clientName: string;
  clientCode: string;
  clientMobile?: string;
  clientProfession?: string;
  husbandOrFatherType?: '' | 'স্বামী' | 'পিতা';
  husbandOrFatherName: string;
  husbandProfession?: string;
  husbandMobile?: string;
  guardianType?: '' | 'স্বামী' | 'অন্যান্য';
  guardianName?: string;
  guardianProfession?: string;
  guardianMobile?: string;

  // Residency & Utility
  isLocal: YesNoValue;
  rentAmount: string;
  hasElectricityBill: YesNoValue;
  electricityBillOwnerName: string;
  electricityBillRelation: string;

  // Loan & Family
  loanDemand: string;
  loanUsageSector?: string;
  projectAge?: string;
  loanRepaymentSource?: string;
  familyMembersCount?: string;
  childrenSon: string;
  childrenDaughter: string;
  marriedChildrenSon: string;
  marriedChildrenDaughter: string;
  studyingChildrenSon: string;
  studyingChildrenDaughter: string;

  // Profession (Bangladesh / Expat) - category line never shown in print/preview
  professionCategory: '' | 'বাংলাদেশ' | 'প্রবাসী';

  // Bangladesh Profession Branch
  bdProfession: string;
  hasTradeLicense: YesNoValue;
  hasAgreement: YesNoValue;
  hasPaySlip: YesNoValue;
  hasBankStatement: YesNoValue;
  incomePeriod: 'দৈনিক' | 'মাসিক';
  incomeAmount: string;
  projectName: string;
  hasAlternativeIncome?: YesNoValue;
  alternativeIncomeSource?: string;
  alternativeIncome?: string;

  // Expat Profession Branch
  expatCountryName?: string;
  hasAqama: YesNoValue;
  hasPassport: YesNoValue;
  expatMonthlyIncome: string;
  hasBkashStatement: YesNoValue;

  // Bank Accounts
  clientBankAccount: string;
  clientBankAccountNo?: string;
  husbandBankAccount: string;
  husbandBankAccountNo?: string;

  // Guarantors
  guarantor1Name: string;
  guarantor1Mobile: string;
  guarantor1Profession: string;
  guarantor1Relation: string;
  guarantor1BankAccount: string;
  guarantor1BankAccountNo?: string;

  guarantor2Name: string;
  guarantor2Mobile: string;
  guarantor2Profession: string;
  guarantor2Relation: string;
  guarantor2BankAccount: string;
  guarantor2BankAccountNo?: string;

  // Other Institution Loan (single legacy + multiple entries)
  otherOrgHasLoan?: YesNoValue;
  otherOrgName?: string;
  otherOrgLoanAmount?: string;
  otherOrgLoanDate?: string;
  otherOrgInstallmentType?: '' | 'সাপ্তাহিক' | 'মাসিক';
  otherOrgLoanBalance?: string;
  otherOrgLoanStatus?: '' | 'নিয়মিত' | 'অনিয়মিত';
  otherOrgLoans?: OtherOrgLoanEntry[];

  // Relative Loan
  relativeHasLoan: YesNoValue;
  relativeName: string;
  relativeLoanAmount: string;
  relativeRelation: string;

  // Remarks & Recommendation & Advice & Project Photo
  visitRemarks?: string;
  recommendationStatus?: '' | 'recommended' | 'further_verification' | 'not_recommended';
  recommendationRemarks?: string;
  advice?: string;
  projectPhoto?: string;

  // Dynamic Custom Fields
  customValues: Record<string, string>;
}

export interface BranchData {
  key: string;
  branchInfo: BranchInfo;
  fieldSettings: FieldSettings;
  visits: LoanVisitRecord[];
  updatedAt: string;
  pendingSync?: boolean;
}

export interface StandardFieldMeta {
  key: string;
  label: string;
  section: string;
}

export const STANDARD_FIELDS: StandardFieldMeta[] = [
  {key: 'orgName', label: 'সংস্থার নাম', section: 'প্রাথমিক ও কর্মীর তথ্য'},
  {key: 'branchName', label: 'শাখার নাম', section: 'প্রাথমিক ও কর্মীর তথ্য'},
  {key: 'date', label: 'তারিখ', section: 'প্রাথমিক ও কর্মীর তথ্য'},
  {key: 'officerNamePin', label: 'কর্মীর নাম ও পিন', section: 'প্রাথমিক ও কর্মীর তথ্য'},
  {key: 'samityName', label: 'সমিতির নাম', section: 'সমিতির তথ্য'},
  {key: 'samityCode', label: 'সমিতি কোড', section: 'সমিতির তথ্য'},
  {key: 'clientName', label: 'গ্রাহকের নাম', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'clientCode', label: 'কোড', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'clientMobile', label: 'গ্রাহকের মোবাইল নাম্বার', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'clientProfession', label: 'গ্রাহকের পেশা', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'husbandOrFatherName', label: 'স্বামী/ পিতার নাম', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'husbandProfession', label: 'স্বামী/ পিতার পেশা', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'guardian', label: 'অভিভাবকের নাম', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'husbandMobile', label: 'স্বামী এর মোবাইল নাম্বার', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'isLocal', label: 'স্থানীয় (হ্যাঁ/ না ও ভাড়ার পরিমাণ)', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'hasElectricityBill', label: 'বিদ্যুৎ বিল (হ্যাঁ/ না ও মালিকের তথ্য)', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'familyMembersCount', label: 'পরিবারের মোট সদস্য সংখ্যা', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'children', label: 'সন্তান (ছেলে/ মেয়ে)', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'marriedChildren', label: 'সন্তান বিবাহিত (ছেলে/ মেয়ে)', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'studyingChildren', label: 'সন্তান এর পড়াশোনা (ছেলে/ মেয়ে)', section: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'},
  {key: 'loanDemand', label: 'ঋণ চাহিদা (টাকা)', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'projectName', label: 'প্রকল্প', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'loanUsageSector', label: 'ঋণ ব্যবহার এর খাত', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'projectAge', label: 'প্রকল্প এর বয়স', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'loanRepaymentSource', label: 'ঋণ পরিশোধ এর উৎস', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'professionSection', label: 'পেশা ও আয় বিবরণী (বাংলাদেশ/ প্রবাসী)', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'alternativeIncome', label: 'বিকল্প আয় (হ্যাঁ/ না, উৎস ও পরিমাণ)', section: 'ঋণ ও আয় ব্যয় তথ্য'},
  {key: 'otherOrgLoan', label: 'অন্য প্রতিষ্ঠানে ঋণের তথ্য', section: 'অন্য প্রতিষ্ঠানে ঋণের তথ্য'},
  {key: 'clientBankAccount', label: 'গ্রাহক এর ব্যাংক হিসাব', section: 'ব্যাংক সংক্রান্ত তথ্য'},
  {key: 'husbandBankAccount', label: 'গ্রাহক এর স্বামীর ব্যাংক হিসাব', section: 'ব্যাংক সংক্রান্ত তথ্য'},
  {key: 'guarantor1', label: '১ম জামিনদার (সকল তথ্য)', section: 'জামিনদারের তথ্য'},
  {key: 'guarantor2', label: '২য় জামিনদার (সকল তথ্য)', section: 'জামিনদারের তথ্য'},
  {key: 'relativeLoan', label: 'সদস্য এর কোন আত্মীয় সংস্থা হতে ঋণ গ্রহণ করেছে', section: 'আত্মীয়ের ঋণ সংক্রান্ত তথ্য'},
  {key: 'visitRemarks', label: 'ভিজিট ও যাচাই সংক্রান্ত মন্তব্য', section: 'ভিজিট ও যাচাই সংক্রান্ত মন্তব্য'},
  {key: 'recommendation', label: 'সুপারিশ ও মন্তব্য', section: 'ভিজিট ও যাচাই সংক্রান্ত মন্তব্য'},
  {key: 'projectPhoto', label: 'প্রকল্পের ছবি', section: 'প্রকল্পের ছবি'},
];

export function createEmptyLoanVisit(branchInfo: BranchInfo): LoanVisitRecord {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');

  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `lv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    serialNo: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approved: false,
    orgName: branchInfo.orgName,
    branchName: branchInfo.branchName,
    date: `${yyyy}-${mm}-${dd}`,
    officerNamePin: '',
    samityName: '',
    samityCode: '',
    clientName: '',
    clientCode: '',
    clientMobile: '',
    clientProfession: '',
    husbandOrFatherType: '',
    husbandOrFatherName: '',
    husbandProfession: '',
    husbandMobile: '',
    guardianType: '',
    guardianName: '',
    guardianProfession: '',
    guardianMobile: '',
    isLocal: '',
    rentAmount: '',
    hasElectricityBill: '',
    electricityBillOwnerName: '',
    electricityBillRelation: '',
    loanDemand: '',
    loanUsageSector: '',
    projectAge: '',
    loanRepaymentSource: '',
    familyMembersCount: '',
    childrenSon: '',
    childrenDaughter: '',
    marriedChildrenSon: '',
    marriedChildrenDaughter: '',
    studyingChildrenSon: '',
    studyingChildrenDaughter: '',
    professionCategory: '',
    bdProfession: '',
    hasTradeLicense: '',
    hasAgreement: '',
    hasPaySlip: '',
    hasBankStatement: '',
    incomePeriod: 'মাসিক',
    incomeAmount: '',
    projectName: '',
    hasAlternativeIncome: '',
    alternativeIncomeSource: '',
    alternativeIncome: '',
    expatCountryName: '',
    hasAqama: '',
    hasPassport: '',
    expatMonthlyIncome: '',
    hasBkashStatement: '',
    clientBankAccount: '',
    clientBankAccountNo: '',
    husbandBankAccount: '',
    husbandBankAccountNo: '',
    guarantor1Name: '',
    guarantor1Mobile: '',
    guarantor1Profession: '',
    guarantor1Relation: '',
    guarantor1BankAccount: '',
    guarantor1BankAccountNo: '',
    guarantor2Name: '',
    guarantor2Mobile: '',
    guarantor2Profession: '',
    guarantor2Relation: '',
    guarantor2BankAccount: '',
    guarantor2BankAccountNo: '',
    otherOrgHasLoan: '',
    otherOrgName: '',
    otherOrgLoanAmount: '',
    otherOrgLoanDate: '',
    otherOrgInstallmentType: '',
    otherOrgLoanBalance: '',
    otherOrgLoanStatus: '',
    otherOrgLoans: [],
    relativeHasLoan: '',
    relativeName: '',
    relativeLoanAmount: '',
    relativeRelation: '',
    visitRemarks: '',
    recommendationStatus: '',
    recommendationRemarks: '',
    advice: '',
    projectPhoto: '',
    customValues: {},
  };
}

export function createEmptyOtherOrgLoan(): OtherOrgLoanEntry {
  return {
    id: `ool_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    orgName: '',
    loanAmount: '',
    loanDate: '',
    installmentType: '',
    loanBalance: '',
    loanStatus: '',
  };
}

export function getOtherOrgLoans(visit: LoanVisitRecord): OtherOrgLoanEntry[] {
  if (Array.isArray(visit.otherOrgLoans) && visit.otherOrgLoans.length > 0) {
    return visit.otherOrgLoans;
  }
  const hasLegacy =
    (visit.otherOrgName || '').trim() ||
    (visit.otherOrgLoanAmount || '').trim() ||
    (visit.otherOrgLoanDate || '').trim() ||
    (visit.otherOrgInstallmentType || '').trim() ||
    (visit.otherOrgLoanBalance || '').trim() ||
    (visit.otherOrgLoanStatus || '').trim();
  if (hasLegacy) {
    return [
      {
        id: 'legacy_other_org_1',
        orgName: visit.otherOrgName || '',
        loanAmount: visit.otherOrgLoanAmount || '',
        loanDate: visit.otherOrgLoanDate || '',
        installmentType: visit.otherOrgInstallmentType || '',
        loanBalance: visit.otherOrgLoanBalance || '',
        loanStatus: visit.otherOrgLoanStatus || '',
      },
    ];
  }
  return [];
}

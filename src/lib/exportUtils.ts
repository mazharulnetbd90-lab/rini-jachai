import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';
import * as XLSX from 'xlsx';
import {getOtherOrgLoans, type FieldSettings, type LoanVisitRecord} from '../types';
import {formatDateDisplay, toBnDigits} from './dateUtils';

export interface SheetRow {
  section: string;
  label: string;
  value: string;
}

function isFieldEnabled(fieldKey: string, settings: FieldSettings): boolean {
  return !settings.disabledStandardFields.includes(fieldKey);
}

export function buildFilledClientRows(visit: LoanVisitRecord, settings: FieldSettings): SheetRow[] {
  const rows: SheetRow[] = [];
  const push = (section: string, label: string, val?: string | null) => {
    const trimmed = (val ?? '').trim();
    if (trimmed.length > 0) {
      rows.push({section, label, value: trimmed});
    }
  };

  if ((visit.serialNo || '').trim()) push('প্রাথমিক ও কর্মীর তথ্য', 'ক্রমিক নং', toBnDigits(visit.serialNo || ''));
  if (isFieldEnabled('orgName', settings)) push('প্রাথমিক ও কর্মীর তথ্য', 'সংস্থার নাম', visit.orgName);
  if (isFieldEnabled('branchName', settings)) push('প্রাথমিক ও কর্মীর তথ্য', 'শাখার নাম', visit.branchName);
  if (isFieldEnabled('date', settings)) push('প্রাথমিক ও কর্মীর তথ্য', 'তারিখ', formatDateDisplay(visit.date));
  if (isFieldEnabled('officerNamePin', settings)) push('প্রাথমিক ও কর্মীর তথ্য', 'কর্মীর নাম ও পিন', visit.officerNamePin);

  if (isFieldEnabled('samityName', settings)) push('সমিতির তথ্য', 'সমিতির নাম', visit.samityName);
  if (isFieldEnabled('samityCode', settings)) push('সমিতির তথ্য', 'সমিতি কোড', visit.samityCode);

  if (isFieldEnabled('clientName', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'গ্রাহকের নাম', visit.clientName);
  if (isFieldEnabled('clientCode', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'কোড', visit.clientCode);
  if (isFieldEnabled('clientMobile', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'গ্রাহকের মোবাইল নাম্বার', visit.clientMobile);
  if (isFieldEnabled('clientProfession', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'গ্রাহকের পেশা', visit.clientProfession);
  const relationPrefix =
    visit.husbandOrFatherType === 'পিতা'
      ? 'পিতার'
      : visit.husbandOrFatherType === 'স্বামী'
        ? 'স্বামীর'
        : 'স্বামী/পিতার';
  if (isFieldEnabled('husbandOrFatherName', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', `${relationPrefix} নাম`, visit.husbandOrFatherName);
  if (isFieldEnabled('husbandProfession', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', `${relationPrefix} পেশা`, visit.husbandProfession);
  if (isFieldEnabled('guardian', settings) && visit.guardianType !== 'স্বামী') {
    if (visit.guardianName?.trim() || visit.guardianProfession?.trim() || visit.guardianMobile?.trim()) {
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'অভিভাবকের নাম', visit.guardianName);
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'অভিভাবকের পেশা', visit.guardianProfession);
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'অভিভাবকের মোবাইল নং', visit.guardianMobile);
    }
  }
  if (isFieldEnabled('husbandMobile', settings)) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', `${relationPrefix} মোবাইল নাম্বার`, visit.husbandMobile);

  if (isFieldEnabled('isLocal', settings)) {
    if (visit.isLocal) {
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'স্থানীয়', visit.isLocal);
    }
    if (visit.isLocal === 'না' && visit.rentAmount.trim()) {
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'ভাড়ার পরিমাণ', `${visit.rentAmount.trim()} টাকা`);
    }
  }

  if (isFieldEnabled('hasElectricityBill', settings)) {
    if (visit.hasElectricityBill) {
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'বিদ্যুৎ বিল (নিজ নামে)', visit.hasElectricityBill);
    }
    if (visit.hasElectricityBill === 'না') {
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'কার নামের বিদ্যুৎ বিল', visit.electricityBillOwnerName);
      push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'তার সাথে সম্পর্ক', visit.electricityBillRelation);
    }
  }

  if (isFieldEnabled('familyMembersCount', settings) && (visit.familyMembersCount || '').trim()) {
    const m = (visit.familyMembersCount || '').trim();
    push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'পরিবারের মোট সদস্য সংখ্যা', m.includes('জন') ? m : `${m} জন`);
  }

  if (isFieldEnabled('children', settings)) {
    const parts: string[] = [];
    if (visit.childrenSon.trim()) parts.push(`ছেলে ${visit.childrenSon.trim()} জন`);
    if (visit.childrenDaughter.trim()) parts.push(`মেয়ে ${visit.childrenDaughter.trim()} জন`);
    if (parts.length > 0) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'সন্তান', parts.join(', '));
  }

  if (isFieldEnabled('marriedChildren', settings)) {
    const parts: string[] = [];
    if (visit.marriedChildrenSon.trim()) parts.push(`ছেলে ${visit.marriedChildrenSon.trim()} জন`);
    if (visit.marriedChildrenDaughter.trim()) parts.push(`মেয়ে ${visit.marriedChildrenDaughter.trim()} জন`);
    if (parts.length > 0) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'সন্তান বিবাহিত', parts.join(', '));
  }

  if (isFieldEnabled('studyingChildren', settings)) {
    const parts: string[] = [];
    if (visit.studyingChildrenSon.trim()) parts.push(`ছেলে ${visit.studyingChildrenSon.trim()} জন`);
    if (visit.studyingChildrenDaughter.trim()) parts.push(`মেয়ে ${visit.studyingChildrenDaughter.trim()} জন`);
    if (parts.length > 0) push('গ্রাহক পরিচিতি ও পারিবারিক তথ্য', 'সন্তান এর পড়াশোনা', parts.join(', '));
  }

  if (isFieldEnabled('loanDemand', settings) && visit.loanDemand.trim()) {
    push('ঋণ সংক্রান্ত তথ্য', 'ঋণের চাহিদা', `${visit.loanDemand.trim()} টাকা`);
  }
  if (isFieldEnabled('projectName', settings)) {
    push('ঋণ সংক্রান্ত তথ্য', 'প্রকল্প', visit.projectName);
  }
  if (isFieldEnabled('loanUsageSector', settings) && (visit.loanUsageSector || '').trim()) {
    push('ঋণ সংক্রান্ত তথ্য', 'ঋণ ব্যবহার এর খাত', visit.loanUsageSector);
  }
  if (isFieldEnabled('projectAge', settings) && (visit.projectAge || '').trim()) {
    push('ঋণ সংক্রান্ত তথ্য', 'প্রকল্প এর বয়স', visit.projectAge);
  }
  if (isFieldEnabled('loanRepaymentSource', settings) && (visit.loanRepaymentSource || '').trim()) {
    push('ঋণ সংক্রান্ত তথ্য', 'ঋণ পরিশোধ এর উৎস', visit.loanRepaymentSource);
  }

  // NOTE: "পেশা : বাংলাদেশ/ প্রবাসী" line is intentionally NEVER emitted to Print or Preview!
  if (isFieldEnabled('professionSection', settings)) {
    if (visit.professionCategory === 'বাংলাদেশ' || !visit.professionCategory) {
      push('ঋণ ও আয় ব্যয় তথ্য', 'পেশা', visit.bdProfession);
      const profLower = visit.bdProfession.trim().toLowerCase();
      if (profLower.includes('ব্যবসা') || profLower.includes('business')) {
        push('ঋণ ও আয় ব্যয় তথ্য', 'ট্রেড লাইসেন্স', visit.hasTradeLicense);
        push('ঋণ ও আয় ব্যয় তথ্য', 'চুক্তি পত্র', visit.hasAgreement);
      }
      if (profLower.includes('চাকরি') || profLower.includes('চাকুরী') || profLower.includes('job')) {
        push('ঋণ ও আয় ব্যয় তথ্য', 'পে স্লিপ', visit.hasPaySlip);
        push('ঋণ ও আয় ব্যয় তথ্য', 'ব্যাংক বিবরনী', visit.hasBankStatement);
      }
      if (visit.incomeAmount.trim()) {
        push('ঋণ ও আয় ব্যয় তথ্য', `আয় (${visit.incomePeriod || 'মাসিক'})`, `${visit.incomeAmount.trim()} টাকা`);
      }
    } else if (visit.professionCategory === 'প্রবাসী') {
      push('ঋণ ও আয় ব্যয় তথ্য', 'দেশের নাম', visit.expatCountryName);
      push('ঋণ ও আয় ব্যয় তথ্য', 'আকামা', visit.hasAqama);
      push('ঋণ ও আয় ব্যয় তথ্য', 'পাসপোর্ট', visit.hasPassport);
      push('ঋণ ও আয় ব্যয় তথ্য', 'বিকাশ বিবরনী', visit.hasBkashStatement);
      if (visit.expatMonthlyIncome.trim()) {
        push('ঋণ ও আয় ব্যয় তথ্য', 'মাসিক আয়', `${visit.expatMonthlyIncome.trim()} টাকা`);
      }
    }
  }

  if (isFieldEnabled('alternativeIncome', settings)) {
    if (visit.hasAlternativeIncome === 'না') {
      push('ঋণ ও আয় ব্যয় তথ্য', 'বিকল্প আয়', 'না');
    } else {
      const src = (visit.alternativeIncomeSource || '').trim();
      const amt = (visit.alternativeIncome || '').trim();
      const val =
        src && amt
          ? `${src} (${amt} টাকা)`
          : amt
            ? `${amt} টাকা`
            : src || (visit.hasAlternativeIncome === 'হ্যাঁ' ? 'হ্যাঁ' : '');
      if (val) push('ঋণ ও আয় ব্যয় তথ্য', 'বিকল্প আয়', val);
    }
  }

  if (isFieldEnabled('otherOrgLoan', settings) && visit.otherOrgHasLoan) {
    push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', 'অন্য প্রতিষ্ঠানে ঋণ আছে?', visit.otherOrgHasLoan);
    if (visit.otherOrgHasLoan === 'হ্যাঁ') {
      const entries = getOtherOrgLoans(visit);
      entries.forEach((entry, idx) => {
        const prefix = entries.length > 1 ? `প্রতিষ্ঠান ${toBnDigits(idx + 1)} - ` : '';
        push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', `${prefix}প্রতিষ্ঠানের নাম`, entry.orgName);
        if ((entry.loanAmount || '').trim()) {
          push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', `${prefix}ঋণের পরিমাণ`, `${entry.loanAmount.trim()} টাকা`);
        }
        if ((entry.loanDate || '').trim()) {
          push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', `${prefix}গ্রহনের তারিখ`, formatDateDisplay(entry.loanDate));
        }
        push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', `${prefix}সাপ্তাহিক / মাসিক`, entry.installmentType);
        if ((entry.loanBalance || '').trim()) {
          push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', `${prefix}ঋণ স্থিতি`, `${entry.loanBalance.trim()} টাকা`);
        }
        push('অন্য প্রতিষ্ঠানে ঋণের তথ্য', `${prefix}নিয়মিত / অনিয়মিত`, entry.loanStatus);
      });
    }
  }

  if (isFieldEnabled('clientBankAccount', settings)) {
    push('ব্যাংক সংক্রান্ত তথ্য', 'গ্রাহকের ব্যাংকের নাম', visit.clientBankAccount);
  }
  if (isFieldEnabled('husbandBankAccount', settings)) {
    push('ব্যাংক সংক্রান্ত তথ্য', `${relationPrefix} ব্যাংকের নাম`, visit.husbandBankAccount);
  }

  if (isFieldEnabled('guarantor1', settings)) {
    push('জামিনদারের তথ্য', '১ম জামিনদার - নাম', visit.guarantor1Name);
    push('জামিনদারের তথ্য', '১ম জামিনদার - সম্পর্ক', visit.guarantor1Relation);
    push('জামিনদারের তথ্য', '১ম জামিনদার - মোবাইল নং', visit.guarantor1Mobile);
    push('জামিনদারের তথ্য', '১ম জামিনদার - পেশা', visit.guarantor1Profession);
    push('জামিনদারের তথ্য', '১ম জামিনদার - ব্যাংকের নাম', visit.guarantor1BankAccount);
  }

  if (isFieldEnabled('guarantor2', settings)) {
    push('জামিনদারের তথ্য', '২য় জামিনদার - নাম', visit.guarantor2Name);
    push('জামিনদারের তথ্য', '২য় জামিনদার - সম্পর্ক', visit.guarantor2Relation);
    push('জামিনদারের তথ্য', '২য় জামিনদার - মোবাইল নং', visit.guarantor2Mobile);
    push('জামিনদারের তথ্য', '২য় জামিনদার - পেশা', visit.guarantor2Profession);
    push('জামিনদারের তথ্য', '২য় জামিনদার - ব্যাংকের নাম', visit.guarantor2BankAccount);
  }

  if (isFieldEnabled('relativeLoan', settings)) {
    if (visit.relativeHasLoan) {
      push('আত্মীয়ের ঋণ সংক্রান্ত তথ্য', 'সদস্য এর কোন আত্মীয় সংস্থা হতে ঋণ গ্রহণ করেছে', visit.relativeHasLoan);
    }
    if (visit.relativeHasLoan === 'হ্যাঁ') {
      push('আত্মীয়ের ঋণ সংক্রান্ত তথ্য', 'আত্মীয়ের নাম', visit.relativeName);
      if (visit.relativeLoanAmount.trim()) {
        push('আত্মীয়ের ঋণ সংক্রান্ত তথ্য', 'ঋণের পরিমাণ', `${visit.relativeLoanAmount.trim()} টাকা`);
      }
      push('আত্মীয়ের ঋণ সংক্রান্ত তথ্য', 'সম্পর্ক', visit.relativeRelation);
    }
  }

  if (isFieldEnabled('visitRemarks', settings)) {
    push('ভিজিট ও যাচাই সংক্রান্ত মন্তব্য', 'ভিজিট ও যাচাই সংক্রান্ত মন্তব্য', visit.visitRemarks);
  }

  if (isFieldEnabled('recommendation', settings)) {
    const recLabel =
      visit.recommendationStatus === 'recommended'
        ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো'
        : visit.recommendationStatus === 'further_verification'
          ? 'অধিকতর যাচাই প্রয়োজন'
          : visit.recommendationStatus === 'not_recommended'
            ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো না'
            : '';
    push('ভিজিট ও যাচাই সংক্রান্ত মন্তব্য', 'সুপারিশ', recLabel);
    push('ভিজিট ও যাচাই সংক্রান্ত মন্তব্য', 'সুপারিশ সংক্রান্ত মন্তব্য', visit.recommendationRemarks);
  }

  if (isFieldEnabled('projectPhoto', settings) && visit.projectPhoto) {
    push('প্রকল্পের ছবি', 'প্রকল্পের ছবি', 'সংযুক্ত আছে');
  }

  // Enabled Custom Fields (only if filled)
  for (const field of settings.customFields) {
    if (!field.enabled) continue;
    const val = visit.customValues?.[field.id];
    if (val && val.trim()) {
      push('অতিরিক্ত তথ্য', field.label, field.type === 'date' ? formatDateDisplay(val) : val.trim());
    }
  }

  return rows;
}

export async function generateElementPdfBlob(
  element: HTMLElement,
  orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<Blob> {
  const minTargetWidth = orientation === 'landscape' ? 1123 : 794;
  const rectWidth = Math.max(element.scrollWidth, element.offsetWidth, minTargetWidth);
  const rectHeight = Math.max(element.scrollHeight, element.offsetHeight);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    width: rectWidth,
    height: rectHeight,
    windowWidth: rectWidth,
    windowHeight: rectHeight,
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0,
    onclone: (clonedDoc, clonedEl) => {
      clonedDoc.querySelectorAll('style').forEach((styleEl) => {
        styleEl.remove();
      });
      clonedDoc.querySelectorAll('link[rel="stylesheet"]').forEach((linkEl) => {
        const href = linkEl.getAttribute('href') || '';
        if (!href.includes('fonts.googleapis.com')) {
          linkEl.remove();
        }
      });

      const cleanStyle = clonedDoc.createElement('style');
      cleanStyle.textContent = `
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          width: ${rectWidth}px !important;
          min-width: ${rectWidth}px !important;
          background-color: #ffffff !important;
          color: #0f172a !important;
          overflow: visible !important;
        }
        * {
          box-sizing: border-box;
        }
      `;
      clonedDoc.head.appendChild(cleanStyle);

      clonedEl.style.width = `${rectWidth}px`;
      clonedEl.style.minWidth = `${rectWidth}px`;
      clonedEl.style.margin = '0';
      clonedEl.style.position = 'static';

      let parent = clonedEl.parentElement;
      while (parent && parent !== clonedDoc.documentElement) {
        parent.style.cssText =
          `display: block; position: static; left: auto; top: auto; width: ${rectWidth}px; min-width: ${rectWidth}px; margin: 0; padding: 0; background-color: #ffffff; border: none; box-shadow: none; transform: none; overflow: visible;`;
        parent = parent.parentElement;
      }
    },
  });

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgData = canvas.toDataURL('image/png', 1.0);

  if (orientation === 'portrait') {
    let renderWidth = pageWidth;
    let renderHeight = (canvas.height * renderWidth) / canvas.width;
    if (renderHeight > pageHeight) {
      const scale = pageHeight / renderHeight;
      renderHeight = pageHeight;
      renderWidth = renderWidth * scale;
    }
    const offsetX = (pageWidth - renderWidth) / 2;
    pdf.addImage(imgData, 'PNG', offsetX, 0, renderWidth, renderHeight, undefined, 'FAST');
    return pdf.output('blob');
  }

  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
  heightLeft -= pageHeight;

  while (heightLeft > 1) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;
  }

  return pdf.output('blob');
}

export async function downloadPdfFromElement(
  element: HTMLElement,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<void> {
  const blob = await generateElementPdfBlob(element, orientation);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function sharePdfFromElement(
  element: HTMLElement,
  filename: string,
  title: string
): Promise<'shared' | 'downloaded'> {
  const blob = await generateElementPdfBlob(element, 'portrait');
  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const file = new File([blob], safeName, {type: 'application/pdf'});

  if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({files: [file]})) {
    await navigator.share({
      title,
      text: title,
      files: [file],
    });
    return 'shared';
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

function escapeHtml(str: string): string {
  return toBnDigits(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadClientWordDoc(
  visit: LoanVisitRecord,
  settings: FieldSettings,
  orgLogo?: string
): void {
  const formattedDate = visit.date ? formatDateDisplay(visit.date) : '';
  const guardianDisplay =
    visit.guardianType === 'স্বামী' ? '' : (visit.guardianName || '').trim();
  const guardianProfDisplay =
    visit.guardianType === 'স্বামী' ? '' : (visit.guardianProfession || '').trim();
  const guardianMobileDisplay =
    visit.guardianType === 'স্বামী' ? '' : (visit.guardianMobile || '').trim();
  const guardianExtras = [guardianProfDisplay, guardianMobileDisplay].filter(Boolean).join(', ');

  const localDisplay =
    visit.isLocal === 'হ্যাঁ'
      ? 'হ্যাঁ'
      : visit.isLocal === 'না'
        ? visit.rentAmount.trim()
          ? `না (ভাড়া: ${visit.rentAmount.trim()} টাকা)`
          : 'না'
        : '';

  const electricParts: string[] = [];
  if (visit.electricityBillOwnerName.trim()) {
    electricParts.push(`কার নাম: ${visit.electricityBillOwnerName.trim()}`);
  }
  if (visit.electricityBillRelation.trim()) {
    electricParts.push(`সম্পর্ক: ${visit.electricityBillRelation.trim()}`);
  }
  const electricDisplay =
    visit.hasElectricityBill === 'হ্যাঁ'
      ? 'হ্যাঁ'
      : visit.hasElectricityBill === 'না'
        ? electricParts.length > 0
          ? `না (${electricParts.join(', ')})`
          : 'না'
        : '';

  const isExpat = visit.professionCategory === 'প্রবাসী';
  const bdProfLower = visit.bdProfession.trim().toLowerCase();
  const showBusinessDocs =
    !isExpat &&
    (bdProfLower.includes('ব্যবসা') ||
      bdProfLower.includes('business') ||
      Boolean(visit.hasTradeLicense) ||
      Boolean(visit.hasAgreement));
  const showJobDocs =
    !isExpat &&
    (bdProfLower.includes('চাকরি') ||
      bdProfLower.includes('চাকুরী') ||
      bdProfLower.includes('job') ||
      Boolean(visit.hasPaySlip) ||
      Boolean(visit.hasBankStatement));

  const formatBankDisplay = (bank?: string) => {
    const b = (bank || '').trim();
    if (!b) return '';
    return b === 'নাই' ? 'নাই' : b;
  };

  const familyMembersDisplay = (() => {
    const m = (visit.familyMembersCount || '').trim();
    if (!m) return '';
    return m.includes('জন') ? m : `${m} জন`;
  })();

  const altIncomeDisplay = (() => {
    if (visit.hasAlternativeIncome === 'না') return 'না';
    const src = (visit.alternativeIncomeSource || '').trim();
    const amt = (visit.alternativeIncome || '').trim();
    if (src && amt) return `${src} (${amt} টাকা)`;
    if (amt) return `${amt} টাকা`;
    if (src) return src;
    if (visit.hasAlternativeIncome === 'হ্যাঁ') return 'হ্যাঁ';
    return '';
  })();

  const orgBranchHeader = [
    isFieldEnabled('orgName', settings) && visit.orgName ? visit.orgName.trim() : '',
    isFieldEnabled('branchName', settings) && visit.branchName ? visit.branchName.trim() : '',
  ]
    .filter(Boolean)
    .join(' - ');

  const samityDisplay = [
    isFieldEnabled('samityName', settings) ? (visit.samityName || '').trim() : '',
    isFieldEnabled('samityCode', settings) && visit.samityCode?.trim()
      ? `(${visit.samityCode.trim()})`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const clientNameCodeDisplay = [
    isFieldEnabled('clientName', settings) ? (visit.clientName || '').trim() : '',
    isFieldEnabled('clientCode', settings) && visit.clientCode?.trim()
      ? `(${visit.clientCode.trim()})`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const husbandProfDisplay = (visit.husbandProfession || '').trim()
    ? (visit.husbandProfession || '').trim()
    : isExpat
      ? visit.expatCountryName?.trim()
        ? `প্রবাসী (${visit.expatCountryName.trim()})`
        : 'প্রবাসী'
      : (visit.bdProfession || '').trim();

  const relationPrefix =
    visit.husbandOrFatherType === 'পিতা'
      ? 'পিতার'
      : visit.husbandOrFatherType === 'স্বামী'
        ? 'স্বামীর'
        : 'স্বামী/পিতার';

  const husbandIncomeLabel =
    isExpat || visit.incomePeriod === 'মাসিক'
      ? `${relationPrefix} মাসিক আয়`
      : visit.incomePeriod === 'দৈনিক'
        ? `${relationPrefix} দৈনিক আয়`
        : `${relationPrefix} মাসিক/দৈনিক আয়`;

  const husbandIncomeDisplay =
    isExpat && visit.expatMonthlyIncome?.trim()
      ? `${visit.expatMonthlyIncome.trim()} টাকা`
      : visit.incomeAmount?.trim()
        ? `${visit.incomeAmount.trim()} টাকা${visit.incomePeriod ? ` (${visit.incomePeriod})` : ''}`
        : visit.expatMonthlyIncome?.trim()
          ? `${visit.expatMonthlyIncome.trim()} টাকা (মাসিক)`
          : '';

  const otherOrgEntries = visit.otherOrgHasLoan === 'হ্যাঁ' ? getOtherOrgLoans(visit) : [];

  const wordHtml = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>ঋণ যাচাই প্রতিবেদন - ${escapeHtml(visit.clientName || visit.clientCode || 'গ্রাহক')}</title>
<style>
  @page Section1 {
    size: 595.3pt 841.9pt;
    margin: 20pt 26pt 20pt 26pt;
    mso-header-margin: 10pt;
    mso-footer-margin: 10pt;
  }
  div.Section1 { page: Section1; }
  body {
    font-family: "Noto Sans Bengali", "Hind Siliguri", "SolaimanLipi", "Kalpurush", "Vrinda", Arial, sans-serif;
    color: #0f172a;
    margin: 0;
    font-size: 9pt;
  }
  .sec-title {
    font-weight: bold;
    background: #f1f5f9;
    border-left: 2.5pt solid #0f172a;
    padding: 2.5pt 6pt;
    font-size: 9.8pt;
    margin-top: 8pt;
    margin-bottom: 3pt;
  }
  .line-p {
    margin: 2pt 0;
    font-size: 9pt;
    line-height: 1.35;
  }
  table.box {
    width: 100%;
    border-collapse: collapse;
    margin-top: 3pt;
  }
  table.box th, table.box td {
    border: 1px solid #475569;
    padding: 3.5pt 5pt;
    font-size: 8.5pt;
    background: #ffffff;
    text-align: center;
    vertical-align: middle;
  }
  table.box th {
    font-weight: bold;
    background: #f8fafc;
  }
</style>
</head>
<body>
  <div class="Section1">
    <div style="margin-bottom:7pt;border-bottom:1.5pt solid #0f172a;padding-bottom:4pt;">
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="width:90pt;vertical-align:middle;">${orgLogo ? `<img src="${orgLogo}" style="max-height:38pt;max-width:80pt;" />` : ''}</td>
          <td style="text-align:center;vertical-align:middle;">
            ${orgBranchHeader ? `<div style="font-size:12pt;font-weight:bold;color:#0f172a;">${escapeHtml(orgBranchHeader)}</div>` : ''}
            <div style="font-size:11pt;font-weight:bold;margin-top:2pt;color:#0f172a;">ঋণ যাচাই প্রতিবেদন</div>
          </td>
          <td style="width:90pt;text-align:right;vertical-align:middle;font-size:8.5pt;color:#0f172a;">
            ${visit.serialNo ? `<div style="color:#475569;">ক্রমিক নং</div><div style="font-weight:bold;font-size:9.5pt;">${escapeHtml(toBnDigits(visit.serialNo))}</div>` : ''}
          </td>
        </tr>
      </table>
    </div>

    <div class="line-p" style="border-bottom:1px solid #cbd5e1;padding-bottom:4pt;">
      <strong>কর্মীর নাম ও পিন:</strong> ${escapeHtml(isFieldEnabled('officerNamePin', settings) ? visit.officerNamePin || '—' : '—')} &nbsp;&nbsp;|&nbsp;&nbsp;
      <strong>সমিতির নাম ও কোড:</strong> ${escapeHtml(samityDisplay || '—')} &nbsp;&nbsp;|&nbsp;&nbsp;
      <strong>তারিখ:</strong> ${escapeHtml(isFieldEnabled('date', settings) ? formattedDate || '—' : '—')}
    </div>

    <div class="sec-title">গ্রাহক পরিচিতি ও পারিবারিক তথ্য</div>
    <div class="line-p">
      <strong>গ্রাহকের নাম ও কোড:</strong> <strong>${escapeHtml(clientNameCodeDisplay || '—')}</strong> &nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
      <strong>মোবাইল নাম্বার:</strong> ${escapeHtml(isFieldEnabled('clientMobile', settings) ? visit.clientMobile || '—' : '—')}
    </div>
    <div class="line-p">
      <strong>গ্রাহকের পেশা:</strong> ${escapeHtml(isFieldEnabled('clientProfession', settings) ? visit.clientProfession || '—' : '—')} &nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
      <strong>ব্যাংক হিসাব:</strong> ${escapeHtml(isFieldEnabled('clientBankAccount', settings) ? formatBankDisplay(visit.clientBankAccount) || '—' : '—')}
    </div>
    <div class="line-p">
      <strong>${escapeHtml(relationPrefix)} নাম:</strong> ${escapeHtml(isFieldEnabled('husbandOrFatherName', settings) ? visit.husbandOrFatherName || '—' : '—')} &nbsp;&nbsp;|&nbsp;&nbsp;
      <strong>পেশা:</strong> ${escapeHtml(husbandProfDisplay || '—')} &nbsp;&nbsp;|&nbsp;&nbsp;
      <strong>মোবাইল নাম্বার:</strong> ${escapeHtml(isFieldEnabled('husbandMobile', settings) ? visit.husbandMobile || '—' : '—')} &nbsp;&nbsp;|&nbsp;&nbsp;
      <strong>ব্যাংক হিসাব:</strong> ${escapeHtml(isFieldEnabled('husbandBankAccount', settings) ? formatBankDisplay(visit.husbandBankAccount) || '—' : '—')}
    </div>
    <div class="line-p">
      <strong>${escapeHtml(husbandIncomeLabel)}:</strong> ${escapeHtml(husbandIncomeDisplay || '—')} &nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
      <strong>বিকল্প আয় এর পরিমাণ:</strong> ${escapeHtml(isFieldEnabled('alternativeIncome', settings) ? altIncomeDisplay || '—' : '—')}
    </div>
    ${
      guardianDisplay || guardianExtras || localDisplay || electricDisplay || familyMembersDisplay
        ? `<div class="line-p">
            ${isFieldEnabled('guardian', settings) && (guardianDisplay || guardianExtras) ? `<strong>অভিভাবক:</strong> ${escapeHtml(guardianDisplay || guardianExtras)}${guardianDisplay && guardianExtras ? ` (${escapeHtml(guardianExtras)})` : ''} &nbsp;|&nbsp; ` : ''}
            ${isFieldEnabled('isLocal', settings) && localDisplay ? `<strong>স্থানীয়:</strong> ${escapeHtml(localDisplay)} &nbsp;|&nbsp; ` : ''}
            ${isFieldEnabled('hasElectricityBill', settings) && electricDisplay ? `<strong>বিদ্যুৎ বিল:</strong> ${escapeHtml(electricDisplay)} &nbsp;|&nbsp; ` : ''}
            ${isFieldEnabled('familyMembersCount', settings) && familyMembersDisplay ? `<strong>পরিবারের মোট সদস্য:</strong> ${escapeHtml(familyMembersDisplay)}` : ''}
          </div>`
        : ''
    }

    <div class="sec-title">ঋণ সংক্রান্ত তথ্য</div>
    <div class="line-p">
      <strong>ঋণের চাহিদা:</strong> ${isFieldEnabled('loanDemand', settings) && visit.loanDemand ? `${escapeHtml(visit.loanDemand)} টাকা` : '—'} &nbsp;|&nbsp;
      <strong>প্রকল্প:</strong> ${escapeHtml(isFieldEnabled('projectName', settings) ? visit.projectName || '—' : '—')} &nbsp;|&nbsp;
      <strong>ঋণ ব্যবহার এর খাত:</strong> ${escapeHtml(isFieldEnabled('loanUsageSector', settings) ? visit.loanUsageSector || '—' : '—')} &nbsp;|&nbsp;
      <strong>প্রকল্প এর বয়স:</strong> ${escapeHtml(isFieldEnabled('projectAge', settings) ? visit.projectAge || '—' : '—')} &nbsp;|&nbsp;
      <strong>ঋণ পরিশোধ এর উৎস:</strong> ${escapeHtml(isFieldEnabled('loanRepaymentSource', settings) ? visit.loanRepaymentSource || '—' : '—')}
    </div>

    ${
      isFieldEnabled('otherOrgLoan', settings)
        ? `<div class="sec-title">অন্য প্রতিষ্ঠানে ঋণের তথ্য ${visit.otherOrgHasLoan === 'না' ? '(নাই)' : ''}</div>
           ${
             visit.otherOrgHasLoan === 'হ্যাঁ' || otherOrgEntries.length > 0
               ? `<table class="box">
                    <thead>
                      <tr>
                        <th>ক্রমিক নং</th>
                        <th>সংস্থার নাম</th>
                        <th>ঋণের পরিমাণ</th>
                        <th>গ্রহনের তারিখ</th>
                        <th>সাপ্তাহিক/মাসিক</th>
                        <th>বর্তমান স্থিতি</th>
                        <th>নিয়মিত/অনিয়মিত</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(otherOrgEntries.length > 0 ? otherOrgEntries : [{id: 'e', orgName: '', loanAmount: '', loanDate: '', installmentType: '', loanBalance: '', loanStatus: ''}])
                        .map(
                          (entry, idx) => `<tr>
                            <td>${escapeHtml(toBnDigits(idx + 1))}</td>
                            <td>${escapeHtml(entry.orgName || '—')}</td>
                            <td>${entry.loanAmount ? `${escapeHtml(entry.loanAmount)} টাকা` : '—'}</td>
                            <td>${entry.loanDate ? escapeHtml(formatDateDisplay(entry.loanDate)) : '—'}</td>
                            <td>${escapeHtml(entry.installmentType || '—')}</td>
                            <td>${entry.loanBalance ? `${escapeHtml(entry.loanBalance)} টাকা` : '—'}</td>
                            <td>${escapeHtml(entry.loanStatus || '—')}</td>
                          </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>`
               : ''
           }`
        : ''
    }

    ${
      isFieldEnabled('guarantor1', settings) || isFieldEnabled('guarantor2', settings)
        ? `<div class="sec-title">জামিনদারের তথ্য</div>
           <table class="box">
             <thead>
               <tr>
                 <th>ক্রমিক নং</th>
                 <th>জামিনদারের নাম</th>
                 <th>মোবাইল নাম্বার</th>
                 <th>সম্পর্ক</th>
                 <th>পেশা</th>
                 <th>ব্যাংক হিসাব</th>
               </tr>
             </thead>
             <tbody>
               ${
                 isFieldEnabled('guarantor1', settings)
                   ? `<tr>
                        <td>১</td>
                        <td>${escapeHtml(visit.guarantor1Name || '—')}</td>
                        <td>${escapeHtml(visit.guarantor1Mobile || '—')}</td>
                        <td>${escapeHtml(visit.guarantor1Relation || '—')}</td>
                        <td>${escapeHtml(visit.guarantor1Profession || '—')}</td>
                        <td>${escapeHtml(visit.guarantor1BankAccount || '—')}</td>
                      </tr>`
                   : ''
               }
               ${
                 isFieldEnabled('guarantor2', settings)
                   ? `<tr>
                        <td>২</td>
                        <td>${escapeHtml(visit.guarantor2Name || '—')}</td>
                        <td>${escapeHtml(visit.guarantor2Mobile || '—')}</td>
                        <td>${escapeHtml(visit.guarantor2Relation || '—')}</td>
                        <td>${escapeHtml(visit.guarantor2Profession || '—')}</td>
                        <td>${escapeHtml(visit.guarantor2BankAccount || '—')}</td>
                      </tr>`
                   : ''
               }
             </tbody>
           </table>`
        : ''
    }

    ${
      isFieldEnabled('relativeLoan', settings) && visit.relativeHasLoan
        ? `<div class="sec-title">আত্মীয়ের ঋণ সংক্রান্ত তথ্য</div>
           <div class="line-p">
             <strong>আত্মীয় ঋণ নিয়েছে?:</strong> ${escapeHtml(visit.relativeHasLoan)}
             ${visit.relativeHasLoan === 'হ্যাঁ' ? ` &nbsp;|&nbsp; <strong>আত্মীয়ের নাম:</strong> ${escapeHtml(visit.relativeName || '—')} &nbsp;|&nbsp; <strong>ঋণের পরিমাণ:</strong> ${visit.relativeLoanAmount ? `${escapeHtml(visit.relativeLoanAmount)} টাকা` : '—'} &nbsp;|&nbsp; <strong>সম্পর্ক:</strong> ${escapeHtml(visit.relativeRelation || '—')}` : ''}
           </div>`
        : ''
    }

    ${(() => {
      const filledCustom = settings.customFields.filter(
        (cf) => cf.enabled && (visit.customValues?.[cf.id] || '').trim().length > 0
      );
      if (filledCustom.length === 0) return '';
      return `<div class="sec-title">অতিরিক্ত তথ্য</div><div class="line-p">` +
        filledCustom
          .map((cf) => {
            const val = cf.type === 'date' ? formatDateDisplay(visit.customValues[cf.id]) : visit.customValues[cf.id];
            return `<strong>${escapeHtml(cf.label)}:</strong> ${escapeHtml(val)}`;
          })
          .join(' &nbsp;|&nbsp; ') + `</div>`;
    })()}

    ${(() => {
      const recLabel =
        visit.recommendationStatus === 'recommended'
          ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো'
          : visit.recommendationStatus === 'further_verification'
            ? 'অধিকতর যাচাই প্রয়োজন'
            : visit.recommendationStatus === 'not_recommended'
              ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো না'
              : '';
      const hasRem = isFieldEnabled('visitRemarks', settings) && (visit.visitRemarks || '').trim();
      const hasRec = isFieldEnabled('recommendation', settings) && (recLabel || (visit.recommendationRemarks || '').trim());
      if (!hasRem && !hasRec) return '';
      return `<div class="sec-title">ভিজিট ও যাচাই সংক্রান্ত মন্তব্য</div>` +
        (hasRem ? `<div class="line-p"><strong>ভিজিট ও যাচাই মন্তব্য:</strong> ${escapeHtml(visit.visitRemarks || '')}</div>` : '') +
        (hasRec ? `<div class="line-p">${recLabel ? `<strong>সুপারিশ:</strong> ${escapeHtml(recLabel)} &nbsp;|&nbsp; ` : ''}${visit.recommendationRemarks ? `<strong>মন্তব্য:</strong> ${escapeHtml(visit.recommendationRemarks)}` : ''}</div>` : '');
    })()}

    <table style="width:100%;margin-top:20pt;border-collapse:collapse;">
      <tr>
        <td style="width:55%;"></td>
        <td style="width:45%;text-align:center;border-top:1px solid #0f172a;padding-top:4pt;font-weight:bold;">শাখা ব্যবস্থাপকের স্বাক্ষর</td>
      </tr>
    </table>

    ${
      isFieldEnabled('projectPhoto', settings) && visit.projectPhoto
        ? `<div style="margin-top:10pt;padding:6pt;border:1px solid #475569;text-align:center;">
             <div style="font-weight:bold;margin-bottom:4pt;font-size:9pt;">প্রকল্পের ছবি</div>
             <img src="${visit.projectPhoto}" style="max-height:140pt;max-width:240pt;" />
           </div>`
        : ''
    }
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', wordHtml], {type: 'application/msword;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeClient = (visit.clientName || visit.clientCode || 'client').replace(/[\\/:*?"<>|]/g, '_');
  a.href = url;
  a.download = `ঋণ_যাচাই_${safeClient}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadRegisterExcel(
  visits: LoanVisitRecord[],
  orgName: string,
  branchName: string,
  fromDate: string,
  toDate: string
): void {
  const dateSubtitle =
    fromDate || toDate
      ? `তারিখ: ${fromDate ? formatDateDisplay(fromDate) : 'শুরু'} থেকে ${toDate ? formatDateDisplay(toDate) : 'বর্তমান'}`
      : 'সকল তারিখের তালিকা';

  const rows: (string | number)[][] = [
    [orgName || ''],
    [branchName || ''],
    ['ঋণ যাচাই এর তালিকা', dateSubtitle],
    [],
    [
      'ক্রমিক নং',
      'কর্মীর নাম',
      'তারিখ',
      'সমিতির নাম',
      'সমিতি কোড',
      'গ্রাহকের নাম',
      'কোড',
      'স্বামী/পিতার নাম',
      'চাহিদা',
      'প্রকল্প',
    ],
  ];

  visits.forEach((v, idx) => {
    rows.push([
      v.serialNo ? toBnDigits(v.serialNo) : toBnDigits(idx + 1),
      toBnDigits(v.officerNamePin || ''),
      formatDateDisplay(v.date),
      toBnDigits(v.samityName || ''),
      toBnDigits(v.samityCode || ''),
      toBnDigits(v.clientName || ''),
      toBnDigits(v.clientCode || ''),
      toBnDigits(v.husbandOrFatherName || ''),
      v.loanDemand ? `${toBnDigits(v.loanDemand)} টাকা` : '',
      toBnDigits(v.projectName || ''),
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    {wch: 16},
    {wch: 22},
    {wch: 14},
    {wch: 20},
    {wch: 14},
    {wch: 22},
    {wch: 14},
    {wch: 22},
    {wch: 16},
    {wch: 20},
  ];
  ws['!merges'] = [
    {s: {r: 0, c: 0}, e: {r: 0, c: 9}},
    {s: {r: 1, c: 0}, e: {r: 1, c: 9}},
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ঋণ যাচাই রেজিষ্ট্রার');
  XLSX.writeFile(wb, `ঋণ_যাচাই_রেজিষ্ট্রার_${branchName || 'শাখা'}.xlsx`);
}

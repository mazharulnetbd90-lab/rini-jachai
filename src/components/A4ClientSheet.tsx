import React from 'react';
import {getOtherOrgLoans, type FieldSettings, type LoanVisitRecord} from '../types';
import {formatDateDisplay, toBnDigits} from '../lib/dateUtils';

interface A4ClientSheetProps {
  visit: LoanVisitRecord;
  fieldSettings: FieldSettings;
  orgLogo?: string;
  sheetRef?: React.Ref<HTMLDivElement>;
}

const isEnabled = (key: string, settings: FieldSettings): boolean =>
  !settings.disabledStandardFields.includes(key);

const bn = (val?: string | number | null): string =>
  toBnDigits(String(val ?? '').trim());

export const A4ClientSheet: React.FC<A4ClientSheetProps> = ({
  visit,
  fieldSettings,
  orgLogo,
  sheetRef,
}) => {
  const formattedDate = visit.date ? formatDateDisplay(visit.date) : '';

  const showOrgName = isEnabled('orgName', fieldSettings) && Boolean(bn(visit.orgName));
  const showBranchName = isEnabled('branchName', fieldSettings) && Boolean(bn(visit.branchName));
  const orgBranchHeader = [
    showOrgName ? bn(visit.orgName) : '',
    showBranchName ? bn(visit.branchName) : '',
  ]
    .filter(Boolean)
    .join(' - ');

  const samityDisplay = (() => {
    const sName = isEnabled('samityName', fieldSettings) ? bn(visit.samityName) : '';
    const sCode = isEnabled('samityCode', fieldSettings) ? bn(visit.samityCode) : '';
    if (sName && sCode) return `${sName} (${sCode})`;
    return sName || sCode;
  })();

  const clientNameCodeDisplay = (() => {
    const cName = isEnabled('clientName', fieldSettings) ? bn(visit.clientName) : '';
    const cCode = isEnabled('clientCode', fieldSettings) ? bn(visit.clientCode) : '';
    if (cName && cCode) return `${cName} (${cCode})`;
    return cName || cCode;
  })();

  const formatBankDisplay = (bank?: string) => {
    const b = bn(bank);
    if (!b) return '';
    return b === 'নাই' ? 'নাই' : b;
  };

  const isExpat = visit.professionCategory === 'প্রবাসী';
  const husbandProfDisplay = (() => {
    if (bn(visit.husbandProfession)) return bn(visit.husbandProfession);
    if (!isEnabled('professionSection', fieldSettings)) return '';
    if (isExpat) {
      return bn(visit.expatCountryName) ? `প্রবাসী (${bn(visit.expatCountryName)})` : 'প্রবাসী';
    }
    return bn(visit.bdProfession);
  })();

  const relationPrefix =
    visit.husbandOrFatherType === 'পিতা'
      ? 'পিতার'
      : visit.husbandOrFatherType === 'স্বামী'
        ? 'স্বামীর'
        : 'স্বামী/পিতার';

  const relationNameLabel = `${relationPrefix} নাম`;

  const husbandIncomeLabel =
    isExpat || visit.incomePeriod === 'মাসিক'
      ? `${relationPrefix} মাসিক আয়`
      : visit.incomePeriod === 'দৈনিক'
        ? `${relationPrefix} দৈনিক আয়`
        : `${relationPrefix} মাসিক/দৈনিক আয়`;

  const husbandIncomeDisplay = (() => {
    if (isExpat && bn(visit.expatMonthlyIncome)) {
      return `${bn(visit.expatMonthlyIncome)} টাকা`;
    }
    if (bn(visit.incomeAmount)) {
      return `${bn(visit.incomeAmount)} টাকা${visit.incomePeriod ? ` (${visit.incomePeriod})` : ''}`;
    }
    if (bn(visit.expatMonthlyIncome)) {
      return `${bn(visit.expatMonthlyIncome)} টাকা (মাসিক)`;
    }
    return '';
  })();

  const altIncomeDisplay = (() => {
    if (!isEnabled('alternativeIncome', fieldSettings)) return '';
    if (visit.hasAlternativeIncome === 'না') return 'না';
    const amt = bn(visit.alternativeIncome);
    const src = bn(visit.alternativeIncomeSource);
    if (amt && src) return `${amt} টাকা (${src})`;
    if (amt) return `${amt} টাকা`;
    if (src) return src;
    if (visit.hasAlternativeIncome === 'হ্যাঁ') return 'হ্যাঁ';
    return '';
  })();

  // অভিভাবক যদি স্বামী হয় তাহলে প্রতিবেদনে শো করবে না; স্বামী ব্যতীত অন্য কেউ হলে শো করবে
  const nonHusbandGuardianDisplay = (() => {
    if (!isEnabled('guardian', fieldSettings)) return '';
    if (visit.guardianType === 'স্বামী') return '';
    const gName = bn(visit.guardianName);
    const gProf = bn(visit.guardianProfession);
    const gMobile = bn(visit.guardianMobile);
    const extras = [gProf, gMobile].filter(Boolean).join(', ');
    if (!gName && !extras) return '';
    if (gName && extras) return `${gName} (${extras})`;
    return gName || extras;
  })();

  const localDisplay =
    visit.isLocal === 'হ্যাঁ'
      ? 'হ্যাঁ'
      : visit.isLocal === 'না'
        ? bn(visit.rentAmount)
          ? `না (ভাড়া: ${bn(visit.rentAmount)} টাকা)`
          : 'না'
        : '';

  const electricParts: string[] = [];
  if (bn(visit.electricityBillOwnerName)) electricParts.push(bn(visit.electricityBillOwnerName));
  if (bn(visit.electricityBillRelation)) electricParts.push(bn(visit.electricityBillRelation));
  const electricDisplay =
    visit.hasElectricityBill === 'হ্যাঁ'
      ? 'হ্যাঁ'
      : visit.hasElectricityBill === 'না'
        ? electricParts.length > 0
          ? `না (${electricParts.join(', ')})`
          : 'না'
        : '';

  const familyMembersDisplay = (() => {
    const m = bn(visit.familyMembersCount);
    if (!m) return '';
    return m.includes('জন') ? m : `${m} জন`;
  })();

  const childrenText =
    isEnabled('children', fieldSettings) && (bn(visit.childrenSon) || bn(visit.childrenDaughter))
      ? `ছেলে ${bn(visit.childrenSon) || '০'} জন, মেয়ে ${bn(visit.childrenDaughter) || '০'} জন`
      : '';
  const marriedText =
    isEnabled('marriedChildren', fieldSettings) &&
    (bn(visit.marriedChildrenSon) || bn(visit.marriedChildrenDaughter))
      ? `ছেলে ${bn(visit.marriedChildrenSon) || '০'} জন, মেয়ে ${bn(visit.marriedChildrenDaughter) || '০'} জন`
      : '';
  const studyingText =
    isEnabled('studyingChildren', fieldSettings) &&
    (bn(visit.studyingChildrenSon) || bn(visit.studyingChildrenDaughter))
      ? `ছেলে ${bn(visit.studyingChildrenSon) || '০'} জন, মেয়ে ${bn(visit.studyingChildrenDaughter) || '০'} জন`
      : '';

  const bdProfLower = visit.bdProfession.trim().toLowerCase();
  const showBusinessDocs =
    isEnabled('professionSection', fieldSettings) &&
    !isExpat &&
    (bdProfLower.includes('ব্যবসা') ||
      bdProfLower.includes('business') ||
      Boolean(visit.hasTradeLicense) ||
      Boolean(visit.hasAgreement));
  const showJobDocs =
    isEnabled('professionSection', fieldSettings) &&
    !isExpat &&
    (bdProfLower.includes('চাকরি') ||
      bdProfLower.includes('চাকুরী') ||
      bdProfLower.includes('job') ||
      Boolean(visit.hasPaySlip) ||
      Boolean(visit.hasBankStatement));

  const filledCustomFields = fieldSettings.customFields.filter(
    (cf) => cf.enabled && (visit.customValues?.[cf.id] || '').trim().length > 0
  );

  const recommendationLabel =
    visit.recommendationStatus === 'recommended'
      ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো'
      : visit.recommendationStatus === 'further_verification'
        ? 'অধিকতর যাচাই প্রয়োজন'
        : visit.recommendationStatus === 'not_recommended'
          ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো না'
          : '';

  const otherOrgEntries = visit.otherOrgHasLoan === 'হ্যাঁ' ? getOtherOrgLoans(visit) : [];

  const guarantorRows = [
    isEnabled('guarantor1', fieldSettings)
      ? {
          sl: '১',
          name: bn(visit.guarantor1Name),
          mobile: bn(visit.guarantor1Mobile),
          relation: bn(visit.guarantor1Relation),
          profession: bn(visit.guarantor1Profession),
          bank: formatBankDisplay(visit.guarantor1BankAccount),
        }
      : null,
    isEnabled('guarantor2', fieldSettings)
      ? {
          sl: '২',
          name: bn(visit.guarantor2Name),
          mobile: bn(visit.guarantor2Mobile),
          relation: bn(visit.guarantor2Relation),
          profession: bn(visit.guarantor2Profession),
          bank: formatBankDisplay(visit.guarantor2BankAccount),
        }
      : null,
  ].filter(Boolean) as Array<{
    sl: string;
    name: string;
    mobile: string;
    relation: string;
    profession: string;
    bank: string;
  }>;

  const sectionHeadingWrapStyle: React.CSSProperties = {
    marginTop: '10px',
    marginBottom: '4px',
  };

  const sectionHeadingStyle: React.CSSProperties = {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0f172a',
    backgroundColor: '#f1f5f9',
    borderLeft: '3px solid #0f172a',
    display: 'block',
    padding: '3px 8px',
    letterSpacing: '0.01em',
  };

  const infoTableStyle: React.CSSProperties = {
    width: '100%',
    borderCollapse: 'collapse',
    tableLayout: 'fixed',
    border: 'none',
  };

  const infoCellStyle: React.CSSProperties = {
    border: 'none',
    padding: '2.5px 4px 2.5px 0',
    fontSize: '11.2px',
    lineHeight: 1.38,
    color: '#0f172a',
    verticalAlign: 'top',
    textAlign: 'left',
    wordBreak: 'break-word',
  };

  const thStyle: React.CSSProperties = {
    border: '1px solid #334155',
    padding: '5px 6px',
    fontSize: '10.5px',
    fontWeight: 700,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    textAlign: 'center',
    verticalAlign: 'middle',
    lineHeight: 1.32,
  };

  const tdStyle: React.CSSProperties = {
    border: '1px solid #334155',
    padding: '5px 6px',
    fontSize: '10.6px',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    textAlign: 'center',
    verticalAlign: 'middle',
    lineHeight: 1.35,
    wordBreak: 'break-word',
  };

  const LblVal: React.FC<{label: string; value?: string; boldValue?: boolean}> = ({
    label,
    value,
    boldValue,
  }) => (
    <>
      <span style={{fontWeight: 700, color: '#1e293b'}}>{label}: </span>
      <span style={{fontWeight: boldValue ? 700 : 500, color: '#0f172a'}}>
        {value || '—'}
      </span>
    </>
  );

  const hasExtraFamilyRow1 =
    Boolean(nonHusbandGuardianDisplay) ||
    (isEnabled('isLocal', fieldSettings) && Boolean(localDisplay)) ||
    (isEnabled('hasElectricityBill', fieldSettings) && Boolean(electricDisplay)) ||
    (isEnabled('familyMembersCount', fieldSettings) && Boolean(familyMembersDisplay));

  const hasExtraFamilyRow2 = Boolean(childrenText || marriedText || studyingText);

  const hasDocRow =
    showBusinessDocs ||
    showJobDocs ||
    (isEnabled('professionSection', fieldSettings) && isExpat);

  const showProjectPhoto =
    isEnabled('projectPhoto', fieldSettings) && Boolean(visit.projectPhoto);

  return (
    <div
      ref={sheetRef}
      style={{
        width: '794px',
        minHeight: '1118px',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        padding: '22px 30px',
        boxSizing: 'border-box',
        fontFamily: '"Noto Sans Bengali", "Hind Siliguri", "Plus Jakarta Sans", sans-serif',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{width: '100%'}}>
        {/* Official Header: Left-aligned optional org logo + Centered Org - Branch & Title */}
        <div
          style={{
            width: '100%',
            marginBottom: '8px',
            paddingBottom: '6px',
            borderBottom: '1.5px solid #0f172a',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '130px 1fr 130px',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}>
              {orgLogo ? (
                <img
                  src={orgLogo}
                  alt="সংস্থার লোগো"
                  style={{
                    maxHeight: '48px',
                    maxWidth: '110px',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              ) : null}
            </div>
            <div style={{textAlign: 'center', lineHeight: 1.35}}>
              {orgBranchHeader && (
                <div style={{fontSize: '15.5px', fontWeight: 700, color: '#0f172a'}}>
                  {orgBranchHeader}
                </div>
              )}
              <div style={{fontSize: '13.5px', fontWeight: 700, color: '#0f172a', marginTop: '2px'}}>
                ঋণ যাচাই প্রতিবেদন
              </div>
            </div>
            <div style={{textAlign: 'right', fontSize: '10px', color: '#0f172a', lineHeight: 1.3}}>
              {visit.serialNo ? (
                <>
                  <div style={{color: '#475569', fontWeight: 600}}>ক্রমিক নং</div>
                  <div style={{fontWeight: 700, fontSize: '11px', fontVariantNumeric: 'tabular-nums'}}>
                    {bn(visit.serialNo)}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* ১ম লাইন: কর্মীর নাম ও পিন, সমিতির নাম ও কোড, তারিখ */}
        <table
          style={{
            ...infoTableStyle,
            borderBottom: '1px solid #cbd5e1',
            marginBottom: '2px',
          }}
        >
          <colgroup>
            <col style={{width: '38%'}} />
            <col style={{width: '38%'}} />
            <col style={{width: '24%'}} />
          </colgroup>
          <tbody>
            <tr>
              <td style={{...infoCellStyle, paddingBottom: '5px'}}>
                {isEnabled('officerNamePin', fieldSettings) && (
                  <LblVal label="কর্মীর নাম ও পিন" value={bn(visit.officerNamePin)} />
                )}
              </td>
              <td style={{...infoCellStyle, paddingBottom: '5px'}}>
                {(isEnabled('samityName', fieldSettings) ||
                  isEnabled('samityCode', fieldSettings)) && (
                  <LblVal label="সমিতির নাম ও কোড" value={samityDisplay} />
                )}
              </td>
              <td style={{...infoCellStyle, paddingBottom: '5px', textAlign: 'right', paddingRight: 0}}>
                {isEnabled('date', fieldSettings) && (
                  <LblVal label="তারিখ" value={formattedDate} />
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Section: গ্রাহক পরিচিতি ও পারিবারিক তথ্য */}
        <div>
          <div style={sectionHeadingWrapStyle}>
            <span style={sectionHeadingStyle}>গ্রাহক পরিচিতি ও পারিবারিক তথ্য</span>
          </div>

          {/* ১ম লাইন ও ২য় লাইন (সুসংগঠিত ২ কলাম) */}
          <table style={infoTableStyle}>
            <colgroup>
              <col style={{width: '56%'}} />
              <col style={{width: '44%'}} />
            </colgroup>
            <tbody>
              <tr>
                <td style={infoCellStyle}>
                  <LblVal
                    label="গ্রাহকের নাম ও কোড"
                    value={clientNameCodeDisplay}
                    boldValue
                  />
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('clientMobile', fieldSettings) && (
                    <LblVal label="মোবাইল নাম্বার" value={bn(visit.clientMobile)} />
                  )}
                </td>
              </tr>
              <tr>
                <td style={infoCellStyle}>
                  {isEnabled('clientProfession', fieldSettings) && (
                    <LblVal label="গ্রাহকের পেশা" value={bn(visit.clientProfession)} />
                  )}
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('clientBankAccount', fieldSettings) && (
                    <LblVal
                      label="ব্যাংক হিসাব"
                      value={formatBankDisplay(visit.clientBankAccount)}
                    />
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {/* ৩য় লাইন: স্বামী/পিতার নাম, পেশা, মোবাইল নাম্বার, ব্যাংক হিসাব */}
          <table style={infoTableStyle}>
            <colgroup>
              <col style={{width: '30%'}} />
              <col style={{width: '18%'}} />
              <col style={{width: '25%'}} />
              <col style={{width: '27%'}} />
            </colgroup>
            <tbody>
              <tr>
                <td style={infoCellStyle}>
                  {isEnabled('husbandOrFatherName', fieldSettings) && (
                    <LblVal label={relationNameLabel} value={bn(visit.husbandOrFatherName)} />
                  )}
                </td>
                <td style={infoCellStyle}>
                  <LblVal label="পেশা" value={husbandProfDisplay} />
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('husbandMobile', fieldSettings) && (
                    <LblVal label="মোবাইল নাম্বার" value={bn(visit.husbandMobile)} />
                  )}
                </td>
                <td style={{...infoCellStyle, paddingRight: 0}}>
                  {isEnabled('husbandBankAccount', fieldSettings) && (
                    <LblVal
                      label="ব্যাংক হিসাব"
                      value={formatBankDisplay(visit.husbandBankAccount)}
                    />
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {/* ৪র্থ লাইন: স্বামীর মাসিক/দৈনিক আয়, বিকল্প আয় এর পরিমাণ */}
          <table style={infoTableStyle}>
            <colgroup>
              <col style={{width: '56%'}} />
              <col style={{width: '44%'}} />
            </colgroup>
            <tbody>
              <tr>
                <td style={infoCellStyle}>
                  <LblVal label={husbandIncomeLabel} value={husbandIncomeDisplay} />
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('alternativeIncome', fieldSettings) && (
                    <LblVal label="বিকল্প আয় এর পরিমাণ" value={altIncomeDisplay} />
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {/* অতিরিক্ত পারিবারিক ও আবাসিক তথ্য (যদি প্রযোজ্য/পূরণ করা থাকে) */}
          {hasExtraFamilyRow1 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: '16px',
                rowGap: '2px',
                padding: '2px 0',
                fontSize: '11px',
                lineHeight: 1.35,
              }}
            >
              {nonHusbandGuardianDisplay && (
                <span>
                  <LblVal label="অভিভাবক" value={nonHusbandGuardianDisplay} />
                </span>
              )}
              {isEnabled('isLocal', fieldSettings) && localDisplay && (
                <span>
                  <LblVal label="স্থানীয়" value={localDisplay} />
                </span>
              )}
              {isEnabled('hasElectricityBill', fieldSettings) && electricDisplay && (
                <span>
                  <LblVal label="বিদ্যুৎ বিল" value={electricDisplay} />
                </span>
              )}
              {isEnabled('familyMembersCount', fieldSettings) && familyMembersDisplay && (
                <span>
                  <LblVal label="পরিবারের মোট সদস্য" value={familyMembersDisplay} />
                </span>
              )}
            </div>
          )}

          {hasExtraFamilyRow2 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: '16px',
                rowGap: '2px',
                padding: '2px 0',
                fontSize: '11px',
                lineHeight: 1.35,
              }}
            >
              {childrenText && (
                <span>
                  <LblVal label="সন্তান" value={childrenText} />
                </span>
              )}
              {marriedText && (
                <span>
                  <LblVal label="বিবাহিত" value={marriedText} />
                </span>
              )}
              {studyingText && (
                <span>
                  <LblVal label="পড়াশোনা" value={studyingText} />
                </span>
              )}
            </div>
          )}

          {hasDocRow && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: '16px',
                rowGap: '2px',
                padding: '2px 0',
                fontSize: '11px',
                lineHeight: 1.35,
              }}
            >
              {showBusinessDocs && (
                <>
                  <span>
                    <LblVal label="ট্রেড লাইসেন্স" value={bn(visit.hasTradeLicense)} />
                  </span>
                  <span>
                    <LblVal label="চুক্তি পত্র" value={bn(visit.hasAgreement)} />
                  </span>
                </>
              )}
              {showJobDocs && (
                <>
                  <span>
                    <LblVal label="পে স্লিপ" value={bn(visit.hasPaySlip)} />
                  </span>
                  <span>
                    <LblVal label="ব্যাংক বিবরনী" value={bn(visit.hasBankStatement)} />
                  </span>
                </>
              )}
              {isExpat && (
                <>
                  <span>
                    <LblVal label="দেশের নাম" value={bn(visit.expatCountryName)} />
                  </span>
                  <span>
                    <LblVal label="আকামা" value={bn(visit.hasAqama)} />
                  </span>
                  <span>
                    <LblVal label="পাসপোর্ট" value={bn(visit.hasPassport)} />
                  </span>
                  <span>
                    <LblVal label="বিকাশ বিবরনী" value={bn(visit.hasBkashStatement)} />
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Section: ঋণ সংক্রান্ত তথ্য */}
        <div>
          <div style={sectionHeadingWrapStyle}>
            <span style={sectionHeadingStyle}>ঋণ সংক্রান্ত তথ্য</span>
          </div>
          <table style={infoTableStyle}>
            <colgroup>
              <col style={{width: '18%'}} />
              <col style={{width: '18%'}} />
              <col style={{width: '23%'}} />
              <col style={{width: '17%'}} />
              <col style={{width: '24%'}} />
            </colgroup>
            <tbody>
              <tr>
                <td style={infoCellStyle}>
                  {isEnabled('loanDemand', fieldSettings) && (
                    <LblVal
                      label="ঋণের চাহিদা"
                      value={bn(visit.loanDemand) ? `${bn(visit.loanDemand)} টাকা` : ''}
                      boldValue
                    />
                  )}
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('projectName', fieldSettings) && (
                    <LblVal label="প্রকল্প" value={bn(visit.projectName)} />
                  )}
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('loanUsageSector', fieldSettings) && (
                    <LblVal label="ঋণ ব্যবহার এর খাত" value={bn(visit.loanUsageSector)} />
                  )}
                </td>
                <td style={infoCellStyle}>
                  {isEnabled('projectAge', fieldSettings) && (
                    <LblVal label="প্রকল্প এর বয়স" value={bn(visit.projectAge)} />
                  )}
                </td>
                <td style={{...infoCellStyle, paddingRight: 0}}>
                  {isEnabled('loanRepaymentSource', fieldSettings) && (
                    <LblVal
                      label="ঋণ পরিশোধ এর উৎস"
                      value={bn(visit.loanRepaymentSource)}
                    />
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section: অন্য প্রতিষ্ঠানে ঋণের তথ্য (টেবিল আকারে ১লাইনে) */}
        {isEnabled('otherOrgLoan', fieldSettings) && (
          <div>
            <div
              style={{
                ...sectionHeadingWrapStyle,
                backgroundColor: '#f1f5f9',
                borderLeft: '3px solid #0f172a',
                padding: '3px 8px',
                display: 'flex',
                alignItems: 'baseline',
                gap: '8px',
              }}
            >
              <span style={{fontSize: '12px', fontWeight: 700, color: '#0f172a'}}>
                অন্য প্রতিষ্ঠানে ঋণের তথ্য
              </span>
              {visit.otherOrgHasLoan === 'না' && (
                <span style={{fontSize: '11px', fontWeight: 600, color: '#0f172a'}}>
                  (নাই / না)
                </span>
              )}
            </div>
            {(visit.otherOrgHasLoan === 'হ্যাঁ' || otherOrgEntries.length > 0) && (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  marginTop: '3px',
                }}
              >
                <colgroup>
                  <col style={{width: '9%'}} />
                  <col style={{width: '19%'}} />
                  <col style={{width: '14%'}} />
                  <col style={{width: '14%'}} />
                  <col style={{width: '15%'}} />
                  <col style={{width: '13%'}} />
                  <col style={{width: '16%'}} />
                </colgroup>
                <thead>
                  <tr>
                    <th style={thStyle}>ক্রমিক নং</th>
                    <th style={thStyle}>সংস্থার নাম</th>
                    <th style={thStyle}>ঋণের পরিমাণ</th>
                    <th style={thStyle}>গ্রহনের তারিখ</th>
                    <th style={thStyle}>সাপ্তাহিক/মাসিক</th>
                    <th style={thStyle}>বর্তমান স্থিতি</th>
                    <th style={thStyle}>নিয়মিত/অনিয়মিত</th>
                  </tr>
                </thead>
                <tbody>
                  {(otherOrgEntries.length > 0
                    ? otherOrgEntries
                    : [
                        {
                          id: 'empty_row',
                          orgName: '',
                          loanAmount: '',
                          loanDate: '',
                          installmentType: '' as const,
                          loanBalance: '',
                          loanStatus: '' as const,
                        },
                      ]
                  ).map((entry, idx) => (
                    <tr key={entry.id || idx}>
                      <td style={tdStyle}>{bn(idx + 1)}</td>
                      <td style={tdStyle}>{bn(entry.orgName) || '—'}</td>
                      <td style={tdStyle}>
                        {bn(entry.loanAmount) ? `${bn(entry.loanAmount)} টাকা` : '—'}
                      </td>
                      <td style={tdStyle}>
                        {entry.loanDate ? formatDateDisplay(entry.loanDate) : '—'}
                      </td>
                      <td style={tdStyle}>
                        {bn(entry.installmentType) || '—'}
                      </td>
                      <td style={tdStyle}>
                        {bn(entry.loanBalance) ? `${bn(entry.loanBalance)} টাকা` : '—'}
                      </td>
                      <td style={tdStyle}>
                        {bn(entry.loanStatus) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Section: জামিনদারের তথ্য (টেবিল আকারে ১লাইনে) */}
        {guarantorRows.length > 0 && (
          <div>
            <div style={sectionHeadingWrapStyle}>
              <span style={sectionHeadingStyle}>জামিনদারের তথ্য</span>
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                tableLayout: 'fixed',
                marginTop: '3px',
              }}
            >
              <colgroup>
                <col style={{width: '9%'}} />
                <col style={{width: '22%'}} />
                <col style={{width: '16%'}} />
                <col style={{width: '12%'}} />
                <col style={{width: '14%'}} />
                <col style={{width: '27%'}} />
              </colgroup>
              <thead>
                <tr>
                  <th style={thStyle}>ক্রমিক নং</th>
                  <th style={thStyle}>জামিনদারের নাম</th>
                  <th style={thStyle}>মোবাইল নাম্বার</th>
                  <th style={thStyle}>সম্পর্ক</th>
                  <th style={thStyle}>পেশা</th>
                  <th style={thStyle}>ব্যাংক হিসাব</th>
                </tr>
              </thead>
              <tbody>
                {guarantorRows.map((g) => (
                  <tr key={g.sl}>
                    <td style={tdStyle}>{g.sl}</td>
                    <td style={tdStyle}>{g.name || '—'}</td>
                    <td style={tdStyle}>{g.mobile || '—'}</td>
                    <td style={tdStyle}>{g.relation || '—'}</td>
                    <td style={tdStyle}>{g.profession || '—'}</td>
                    <td style={tdStyle}>{g.bank || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Section: আত্মীয়ের ঋণ সংক্রান্ত তথ্য (যদি পূরণ করা থাকে) */}
        {isEnabled('relativeLoan', fieldSettings) && visit.relativeHasLoan && (
          <div>
            <div style={sectionHeadingWrapStyle}>
              <span style={sectionHeadingStyle}>আত্মীয়ের ঋণ সংক্রান্ত তথ্য</span>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: '16px',
                rowGap: '2px',
                padding: '2px 0',
                fontSize: '11.2px',
                lineHeight: 1.38,
              }}
            >
              <span>
                <LblVal label="আত্মীয় ঋণ নিয়েছে?" value={visit.relativeHasLoan} />
              </span>
              {visit.relativeHasLoan === 'হ্যাঁ' && (
                <>
                  <span>
                    <LblVal label="আত্মীয়ের নাম" value={bn(visit.relativeName)} />
                  </span>
                  <span>
                    <LblVal
                      label="ঋণের পরিমাণ"
                      value={
                        bn(visit.relativeLoanAmount)
                          ? `${bn(visit.relativeLoanAmount)} টাকা`
                          : ''
                      }
                    />
                  </span>
                  <span>
                    <LblVal label="সম্পর্ক" value={bn(visit.relativeRelation)} />
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* কাস্টম ফিল্ডসমূহ (যদি পূরণ করা থাকে) */}
        {filledCustomFields.length > 0 && (
          <div>
            <div style={sectionHeadingWrapStyle}>
              <span style={sectionHeadingStyle}>অতিরিক্ত তথ্য</span>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: '16px',
                rowGap: '2px',
                padding: '2px 0',
                fontSize: '11.2px',
                lineHeight: 1.38,
              }}
            >
              {filledCustomFields.map((cf) => (
                <span key={cf.id}>
                  <LblVal
                    label={bn(cf.label)}
                    value={
                      cf.type === 'date'
                        ? formatDateDisplay(visit.customValues[cf.id])
                        : bn(visit.customValues[cf.id])
                    }
                  />
                </span>
              ))}
            </div>
          </div>
        )}

        {/* মন্তব্য ও সুপারিশ (যদি পূরণ করা থাকে) */}
        {((isEnabled('visitRemarks', fieldSettings) && bn(visit.visitRemarks)) ||
          (isEnabled('recommendation', fieldSettings) &&
            (recommendationLabel || bn(visit.recommendationRemarks)))) && (
          <div>
            <div style={sectionHeadingWrapStyle}>
              <span style={sectionHeadingStyle}>ভিজিট ও যাচাই সংক্রান্ত মন্তব্য</span>
            </div>
            {isEnabled('visitRemarks', fieldSettings) && bn(visit.visitRemarks) && (
              <div style={{fontSize: '11.2px', lineHeight: 1.38, padding: '2px 0'}}>
                <LblVal label="ভিজিট ও যাচাই মন্তব্য" value={bn(visit.visitRemarks)} />
              </div>
            )}
            {isEnabled('recommendation', fieldSettings) &&
              (recommendationLabel || bn(visit.recommendationRemarks)) && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    columnGap: '16px',
                    rowGap: '2px',
                    fontSize: '11.2px',
                    lineHeight: 1.38,
                    padding: '2px 0',
                  }}
                >
                  {recommendationLabel && (
                    <span>
                      <LblVal label="সুপারিশ" value={recommendationLabel} boldValue />
                    </span>
                  )}
                  {bn(visit.recommendationRemarks) && (
                    <span>
                      <LblVal label="মন্তব্য" value={bn(visit.recommendationRemarks)} />
                    </span>
                  )}
                </div>
              )}
          </div>
        )}
      </div>

      {/* Bottom Area: Branch Manager Signature Only + Project Photo at the Very Bottom */}
      <div style={{width: '100%', marginTop: '14px'}}>
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'flex-end',
            paddingTop: '16px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: '#0f172a',
          }}
        >
          <div
            style={{
              borderTop: '1px solid #0f172a',
              paddingTop: '4px',
              minWidth: '190px',
              textAlign: 'center',
            }}
          >
            শাখা ব্যবস্থাপকের স্বাক্ষর
          </div>
        </div>

        {showProjectPhoto && (
          <div
            style={{
              marginTop: '12px',
              padding: '6px 8px',
              border: '1px solid #475569',
              textAlign: 'center',
              backgroundColor: '#ffffff',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#0f172a',
                marginBottom: '5px',
              }}
            >
              প্রকল্পের ছবি
            </div>
            <div style={{display: 'flex', justifyContent: 'center'}}>
              <img
                src={visit.projectPhoto}
                alt="প্রকল্পের ছবি"
                style={{
                  maxHeight: '165px',
                  maxWidth: '300px',
                  objectFit: 'contain',
                  display: 'block',
                  border: '1px solid #cbd5e1',
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

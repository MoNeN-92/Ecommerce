/**
 * Installment partners. Only Bank of Georgia is active right now.
 * To add another bank later, add it to INSTALLMENT_BANKS and to
 * components/shared/installment-bank-logo.tsx.
 */
export type InstallmentBankId = "Bank of Georgia";

export type InstallmentBankInfo = {
  id: InstallmentBankId;
  nameKa: string;
  nameEn: string;
  shortName: string;
  accentClass: string;
  panelClass: string;
  badgeClass: string;
};

export const INSTALLMENT_BANKS: InstallmentBankInfo[] = [
  {
    id: "Bank of Georgia",
    nameKa: "საქართველოს ბანკი",
    nameEn: "Bank of Georgia",
    shortName: "BOG",
    accentClass: "border-[#ff6a00]/25 bg-[#fff5eb] hover:border-[#ff6a00]/50 hover:bg-[#ffefe0]",
    panelClass: "border-[#ff6a00]/30 bg-[#fff5eb]",
    badgeClass: "bg-[#ff6a00] text-white"
  }
];

export const DEFAULT_INSTALLMENT_BANK: InstallmentBankId = "Bank of Georgia";

/** Month options offered in checkout. Final terms are set by the bank. */
export const INSTALLMENT_MONTH_OPTIONS = [3, 6, 12, 18, 24] as const;
export const DEFAULT_INSTALLMENT_MONTHS = 12;
/** Longest term, used for the "from X ₾ / month" teaser on cards. */
export const MAX_INSTALLMENT_MONTHS = 24;

export function getInstallmentBankInfo(bankId: string) {
  return INSTALLMENT_BANKS.find((bank) => bank.id === bankId) ?? INSTALLMENT_BANKS[0];
}

/**
 * Rough monthly amount (price / months) for display only.
 * The real amount depends on the bank's interest and approval.
 */
export function estimateMonthlyPayment(price: number, months: number = MAX_INSTALLMENT_MONTHS) {
  if (!months || months <= 0) return price;
  return Math.ceil((price / months) * 100) / 100;
}

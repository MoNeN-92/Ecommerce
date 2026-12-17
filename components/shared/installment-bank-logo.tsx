import { cn } from "@/lib/utils";
import { getInstallmentBankInfo, type InstallmentBankId } from "@/lib/installment-banks";

function BogLogo() {
  return (
    <svg viewBox="0 0 222 40" className="h-10 w-auto" aria-hidden="true">
      <rect width="222" height="40" rx="10" fill="#FF6A00" />
      <circle cx="24" cy="20" r="11" fill="#fff" opacity="0.95" />
      <text x="45" y="25" fill="#fff" fontSize="13.5" fontWeight="700" fontFamily="Arial, sans-serif" letterSpacing="0.4">
        BANK OF GEORGIA
      </text>
    </svg>
  );
}

export function InstallmentBankLogo({
  bankId,
  className
}: {
  bankId: InstallmentBankId | string;
  className?: string;
}) {
  const bank = getInstallmentBankInfo(bankId);

  return (
    <div className={cn("inline-flex items-center", className)} aria-label={bank.nameEn} title={bank.nameEn}>
      <BogLogo />
    </div>
  );
}

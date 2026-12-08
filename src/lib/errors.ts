export const SHEETS_ERROR_CODES = [
  "UNAUTHORIZED",
  "BAD_REQUEST",
  "INVALID_PHONE",
  "INVALID_TRX",
  "NOT_FOUND",
  "TRX_IN_USE",
  "ALREADY_SUBMITTED",
  "ALREADY_REVIEWED",
  "BAD_STATE",
  "TOO_MANY_PENDING",
  "BUSY",
  "INTERNAL",
] as const;

export type SheetsErrorCode = (typeof SHEETS_ERROR_CODES)[number];

const FRIENDLY_MESSAGES: Record<SheetsErrorCode, string> = {
  UNAUTHORIZED: "Something went wrong. Please try again.",
  BAD_REQUEST: "Some information was missing or invalid. Please check and try again.",
  INVALID_PHONE: "Please enter a valid Bangladesh mobile number.",
  INVALID_TRX: "Please enter a valid bKash TrxID.",
  NOT_FOUND: "We could not find that order. Please check the order ID and phone number.",
  TRX_IN_USE: "This TrxID was already used. Please check and enter the correct TrxID.",
  ALREADY_SUBMITTED: "This payment was already submitted. We are checking it now.",
  ALREADY_REVIEWED: "A review for this order was already submitted.",
  BAD_STATE: "This action is not available for this order right now.",
  TOO_MANY_PENDING: "You have too many pending orders. Please wait for verification or contact support.",
  BUSY: "Please try again.",
  INTERNAL: "Please try again.",
};

export function getFriendlyErrorMessage(code: string): string {
  if (code in FRIENDLY_MESSAGES) {
    return FRIENDLY_MESSAGES[code as SheetsErrorCode];
  }
  return "Something went wrong. Please try again.";
}

export function isRetryableError(code: string): boolean {
  return code === "BUSY" || code === "INTERNAL" || code === "NETWORK_ERROR";
}

export class SheetsError extends Error {
  code: SheetsErrorCode | "NETWORK_ERROR" | "UNKNOWN";
  status: number;

  constructor(
    code: SheetsErrorCode | "NETWORK_ERROR" | "UNKNOWN",
    message?: string,
    status = 0,
  ) {
    super(message ?? getFriendlyErrorMessage(code));
    this.name = "SheetsError";
    this.code = code;
    this.status = status;
  }
}

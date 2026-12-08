export const VEHICLE_TYPES = [
  "Hatchback",
  "Sedan",
  "SUV / MUV",
  "Electric Vehicle (EV)",
  "Luxury / Sports",
  "Commercial / Cab",
  "Two-Wheeler",
] as const;

export const RELATIONSHIPS = [
  "Spouse",
  "Father",
  "Mother",
  "Son",
  "Daughter",
  "Brother",
  "Sister",
  "Friend",
  "Colleague",
  "Family Doctor",
] as const;

export const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const ORDER_STATUSES = [
  "new",
  "pending_payment",
  "payment_verified",
  "processing",
  "dispatched",
  "delivered",
  "cancelled",
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  new: "New Order",
  pending_payment: "Pending Payment",
  payment_verified: "Payment Verified",
  processing: "Ready for Download",
  dispatched: "Card Issued",
  delivered: "Completed / Active",
  cancelled: "Cancelled",
};

export function formatCurrencyINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export function maskPhoneNumber(mobile: string): string {
  const digits = mobile.replace(/\s+/g, "");
  if (digits.length <= 4) return "****";
  return `${"*".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export function parseDeviceType(userAgent: string | null): { deviceType: string; summary: string } {
  if (!userAgent) return { deviceType: "Unknown", summary: "Browser" };
  const ua = userAgent.toLowerCase();
  const deviceType = /ipad|tablet/.test(ua)
    ? "Tablet"
    : /mobile|iphone|android/.test(ua)
    ? "Mobile"
    : "Desktop";
  const os = /android/.test(ua)
    ? "Android"
    : /iphone|ipad|ios/.test(ua)
    ? "iOS"
    : /windows/.test(ua)
    ? "Windows"
    : /mac/.test(ua)
    ? "macOS"
    : "Linux";
  return { deviceType, summary: `${deviceType} (${os})` };
}

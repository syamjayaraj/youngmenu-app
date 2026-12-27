export const money = (value: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: value % 1 ? 2 : 0 }).format(value);

export const timeLabel = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true });
};

export const statusLabel: Record<string, string> = {
  pending: "Placed", accepted: "Accepted", preparing: "Cooking", ready: "Ready", completed: "Completed", cancelled: "Cancelled",
};

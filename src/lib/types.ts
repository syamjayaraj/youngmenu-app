/** Shapes returned by the CMS storefront API and the youngmenu.com directory API. */

export interface StorefrontStore {
  name: string;
  slug: string;
  description?: string | null;
  businessType: string;
  currency: string;
  phone?: string | null;
  address?: string | null;
  cgst: number;
  sgst: number;
}

export interface OrderingSettings {
  enabled: boolean;
  paused: boolean;
  pickup: boolean;
  delivery: boolean;
  deliveryFee: number;
  minimumOrder: number;
  deliveryPostcodes: string[];
  phoneVerification: "off" | "optional" | "required" | string;
  slotCapacity: number;
  timezone: string;
  [key: string]: unknown;
}

export interface ModifierOption { id: number; name: string; price: number }
export interface ModifierGroup { id: number; name: string; min: number; max: number; options: ModifierOption[] }
export interface ServicePeriod { name: string; key?: string; startTime?: string | null; endTime?: string | null; isActive?: boolean }

export interface MenuItem {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  image?: string | null;
  category: string;
  isVeg?: boolean | null;
  available: boolean;
  includes: { name: string; quantity: number }[];
  allergens: string[];
  periods: ServicePeriod[];
  groups: ModifierGroup[];
}

export interface StorefrontMenu { store: StorefrontStore; settings: OrderingSettings; items: MenuItem[] }

export type OrderType = "takeaway" | "delivery";

export interface CheckoutItem { menuItem: number; quantity: number; modifiers: number[]; notes?: string }
export interface CheckoutInput {
  orderType: OrderType;
  items: CheckoutItem[];
  customerName: string;
  customerPhone: string;
  address?: string;
  postcode?: string;
  note?: string;
  scheduledFor: string;
}

export interface PublicOrderLine { name: string; quantity: number; price: number; total: number; modifiers: string[] }
export interface PublicOrder {
  orderNumber: string;
  status: "pending" | "accepted" | "preparing" | "ready" | "completed" | "cancelled" | string;
  paymentStatus: "unpaid" | "partial" | "paid" | string;
  orderType: OrderType | "dine_in" | string;
  scheduledFor?: string | null;
  subtotal: number;
  tax: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  cancelReason?: string;
  items: PublicOrderLine[];
  store?: { name: string; slug: string; currency: string; phone?: string };
}

export interface TrackResponse { order: PublicOrder; currency: string; storeName: string; storePhone?: string; timezone: string }

export interface CustomerAccount {
  id: number;
  phone: string;
  name: string;
  email: string;
  savedAddresses: { label?: string; address: string; postcode?: string }[];
  marketingOptIn: boolean;
}

/** youngmenu.com/api/stores */
export interface DirectoryStore {
  slug: string;
  name: string;
  tagline?: string;
  businessType?: string;
  address?: string;
  phone?: string;
  logo?: string;
  hero?: string;
  openingHours?: string;
  whatsappNumber?: string;
  googleMapsUrl?: string;
  instagramUrl?: string;
  ordersOnline?: boolean;
}

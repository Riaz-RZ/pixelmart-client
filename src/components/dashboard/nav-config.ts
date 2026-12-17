import {
  ClipboardList,
  CreditCard,
  Download,
  DollarSign,
  Heart,
  LayoutDashboard,
  Package,
  Plus,
  ReceiptText,
  ShoppingBag,
  Star,
  Store,
  Ticket,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Role } from "@/types/models";

/** A single sidebar/navbar link. */
export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

/** A grouped block of links; `title` renders as an uppercase eyebrow (DESIGN_SYSTEM §9.3). */
export type NavSection = {
  title?: string;
  items: NavItem[];
};

/**
 * The single source of navigation truth (plan §7.4 / ROUTE_MAP §7–9).
 * `getNavSections(role)` feeds the dashboard sidebar, and the same data is
 * used by the navbar and the `/dashboard` role router — they can never disagree.
 *
 * Sellers hold no purchase capability: their list contains NO buyer section
 * (Purchases, Downloads, Reviews, Wishlist, Become a Seller).
 */
export const NAV_SECTIONS: Record<Role, NavSection[]> = {
  buyer: [
    {
      items: [
        { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
        { label: "Purchases", href: "/dashboard/orders", icon: ReceiptText },
        { label: "Downloads", href: "/dashboard/downloads", icon: Download },
        { label: "Reviews", href: "/dashboard/reviews", icon: Star },
        { label: "Wishlist", href: "/dashboard/wishlist", icon: Heart },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Become a Seller", href: "/dashboard/become-seller", icon: Store },
        { label: "Profile", href: "/dashboard/profile", icon: User },
      ],
    },
  ],
  seller: [
    {
      items: [
        { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard },
        { label: "Products", href: "/dashboard/seller/products", icon: Package },
        { label: "New Product", href: "/dashboard/seller/products/new", icon: Plus },
        { label: "Sales / Orders", href: "/dashboard/seller/sales", icon: ShoppingBag },
        { label: "Earnings", href: "/dashboard/seller/earnings", icon: DollarSign },
        { label: "Reviews", href: "/dashboard/seller/reviews", icon: Star },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Store Profile", href: "/dashboard/seller/profile", icon: Store },
        { label: "Profile", href: "/dashboard/profile", icon: User },
      ],
    },
  ],
  admin: [
    {
      items: [
        { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
        { label: "Users", href: "/dashboard/admin/users", icon: Users },
        { label: "Applications", href: "/dashboard/admin/applications", icon: ClipboardList },
        { label: "Products", href: "/dashboard/admin/products", icon: Package },
        { label: "Orders", href: "/dashboard/admin/orders", icon: ReceiptText },
        { label: "Payments", href: "/dashboard/admin/payments", icon: CreditCard },
        { label: "Reviews", href: "/dashboard/admin/reviews", icon: Star },
        { label: "Coupons", href: "/dashboard/admin/coupons", icon: Ticket },
      ],
    },
    {
      title: "Account",
      items: [{ label: "Profile", href: "/dashboard/profile", icon: User }],
    },
  ],
};

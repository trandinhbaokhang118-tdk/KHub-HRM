// Proposed KHub catalog based on the supplied reference. No paid entitlement
// is granted until a billing service and commercial policy are configured.
export const subscriptionPlans = [
  { code: "kh4", name: "KH4", employeeLimit: 4, monthlyPrice: 80000 },
  { code: "kh10", name: "KH10", employeeLimit: 10, monthlyPrice: 150000 },
  { code: "kh20", name: "KH20", employeeLimit: 20, monthlyPrice: 200000 },
  { code: "kh30", name: "KH30", employeeLimit: 30, monthlyPrice: 250000 },
  { code: "kh50", name: "KH50", employeeLimit: 50, monthlyPrice: 350000 },
  { code: "khmax", name: "KH MAX", employeeLimit: null, monthlyPrice: 550000 },
] as const;
export type SubscriptionPlan = (typeof subscriptionPlans)[number];
export const formatPrice = (value: number) =>
  new Intl.NumberFormat("vi-VN").format(value) + "đ";

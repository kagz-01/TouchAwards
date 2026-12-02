import { getProduct, lineTotal, PRODUCTS, type AddonId, type Product } from "@/lib/catalog";
import { CODES, type CartLine } from "@/lib/store";

export function effectiveQty(line: CartLine) {
  return Math.max(line.qty, line.names.filter(Boolean).length, 1);
}

export function priceCart(lines: CartLine[], code: string, products: Product[] = PRODUCTS) {
  let sub = 0;
  let slowest = 0;
  for (const line of lines) {
    const product = getProduct(line.slug, products);
    if (!product) continue;
    const qty = effectiveQty(line);
    sub += lineTotal(product, qty, line.sizeId, line.addons as AddonId[]);
    slowest = Math.max(slowest, product.lead);
  }
  const rate = CODES[code.trim().toUpperCase()] ?? 0;
  const discount = Math.round(sub * rate);
  const total = Math.max(0, sub - discount);
  const deposit = total >= 50000;
  const dueNow = deposit ? Math.round(total / 2) : total;
  return { sub, discount, total, dueNow, deposit, rate, slowest };
}

export function priceCheckoutTotals(
  goods: Pick<ReturnType<typeof priceCart>, "total" | "dueNow">,
  deliveryFeeKes: number,
) {
  return {
    total: goods.total + deliveryFeeKes,
    dueNow: goods.dueNow + deliveryFeeKes,
  };
}

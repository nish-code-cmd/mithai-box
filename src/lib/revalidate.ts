import { revalidatePath } from 'next/cache';

/**
 * Call after any admin change that customers can see (products, images, categories, stock, prices, coupons).
 * Drops Next.js's cached copies of the storefront so the next visit shows the new data immediately.
 * Never throws: a cache hiccup must not turn a successful save into an error.
 */
export function revalidateStorefront(): void {
  try {
    revalidatePath('/', 'layout');
  } catch (err) {
    console.error('[revalidate] failed:', (err as Error).message);
  }
}

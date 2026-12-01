/**
 * Prices and delivery charges, used by the shop and by the checkout code in `worker/`.
 * Amounts are in pence. Keep `deliveryCost` in `business.js` saying the same.
 */
export const DELIVERY_PENCE = 395;
/** Delivery is free when the items come to more than this. */
export const FREE_DELIVERY_OVER_PENCE = 6000;

export const deliveryFor = (subtotalPence) =>
	subtotalPence > FREE_DELIVERY_OVER_PENCE ? 0 : DELIVERY_PENCE;

export const money = (pence) => `£${(pence / 100).toFixed(2)}`;

/**
 * Business details used on every policy page. Anything still in [square brackets] is
 * shown highlighted on the site and must be filled in before the pages are relied on.
 * Set an optional detail to null to leave it off (for example, no VAT registration).
 */
export const business = {
	tradingName: 'Blanks By Pinkk',
	/** Your own name if you are a sole trader, or the registered company name. */
	legalName: 'Finn Jamie Kazeminy Mackay',
	/** A real geographic address, not only a PO box. */
	address: '507 Television Centre, Wood Lane, London W12 7FT',
	email: 'hello@blanksbypinkk.com',
	/** Optional. */
	phone: null,
	/** Limited companies only. */
	companyNumber: null,
	/** Only if VAT registered. */
	vatNumber: null,
	deliveryAreas: 'United Kingdom',
	deliveryCost: '£3.95, free on orders over £60',
	deliveryTime: 'Dispatched within 1–2 working days, delivered within 2–3 working days',
	/** Who pays to post back an item the customer has changed their mind about. */
	returnPostage: 'paid by you'
};

export const lastUpdated = '1 December 2026';

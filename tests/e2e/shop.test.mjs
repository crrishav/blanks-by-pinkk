/**
 * End to end: a customer signs up, buys a hoodie and pays; the order reaches the Kazi dashboard,
 * the owner is emailed, and the order tracker shows it, marks it sent and emails the customer.
 * Runs the real Worker and pages under `wrangler dev`, with Stripe, the dashboard and Resend
 * replaced by `stand-in.mjs`. Run with `npm run test:e2e`.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { startStandIn } from './stand-in.mjs';

const SHOP_PORT = 8799;
const STAND_IN_PORT = 8798;
// Browsers keep Secure cookies over plain http only on localhost, so the tracker's sign-in needs it.
const SHOP = `http://localhost:${SHOP_PORT}`;
const STAND_IN = `http://127.0.0.1:${STAND_IN_PORT}`;
const WEBHOOK_SECRET = 'whsec_e2e';
const ADMIN_PASSWORD = 'e2e-admin-password-long';

let standIn, worker, browser;

before(async () => {
	standIn = await startStandIn({ port: STAND_IN_PORT, shop: SHOP, webhookSecret: WEBHOOK_SECRET });

	mkdirSync('.wrangler', { recursive: true });
	writeFileSync(
		'.wrangler/e2e.jsonc',
		JSON.stringify({
			name: 'blanks-by-pinkk-e2e',
			compatibility_date: '2026-11-27',
			main: '../worker/index.js',
			assets: { directory: '../build', binding: 'ASSETS', not_found_handling: '404-page', run_worker_first: true },
			kv_namespaces: [{ binding: 'SIGNUPS', id: 'e2e' }]
		})
	);
	const vars = {
		STRIPE_SECRET_KEY: 'sk_test_e2e',
		STRIPE_API: STAND_IN,
		STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
		DASHBOARD_URL: STAND_IN,
		DASHBOARD_SEND_TEST: '1',
		RESEND_API: STAND_IN,
		RESEND_API_KEY: 're_e2e',
		MAIL_FROM: 'Blanks By Pinkk <orders@blanksbypinkk.com>',
		ORDER_ALERT_TO: 'owner@example.com',
		ADMIN_PASSWORD
	};
	worker = spawn(
		'npx',
		['wrangler', 'dev', '-c', '.wrangler/e2e.jsonc', '--port', String(SHOP_PORT), '--ip', 'localhost',
			'--persist-to', `.wrangler/e2e-state-${Date.now()}`,
			...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])],
		{ stdio: ['ignore', 'pipe', 'pipe'] }
	);
	let log = '';
	worker.stdout.on('data', (d) => (log += d));
	worker.stderr.on('data', (d) => (log += d));
	for (let i = 0; i < 120; i++) {
		try {
			if ((await fetch(`${SHOP}/api/checkout`)).ok) break;
		} catch {}
		await new Promise((r) => setTimeout(r, 500));
		if (i === 119) throw new Error(`wrangler dev did not start:\n${log}`);
	}
	browser = await chromium.launch();
});

after(async () => {
	await browser?.close();
	worker?.kill();
	standIn?.server.close();
});

test('sign up, buy, track and dispatch', async () => {
	const page = await browser.newPage();
	// The welcome popup has its own test below; here it is treated as already seen.
	await page.addInitScript(() => localStorage.setItem('promo-seen', '1'));
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));

	await page.goto(SHOP);
	await page.getByLabel('Email address').fill('Fan@Example.com');
	await page.getByRole('button', { name: 'Subscribe' }).click();
	await page.getByText('You are on the list').waitFor();

	await page.goto(`${SHOP}/products/hd-01-black`);
	await page.getByRole('button', { name: 'Size 2' }).click();
	await page.getByRole('button', { name: 'Add to bag' }).click();
	await page.getByRole('button', { name: 'Checkout' }).click();
	await page.getByText('Thank you for your order').waitFor();

	const [session] = standIn.sessions.values();
	assert.equal(session.webhook.status, 200, session.webhook.text);
	assert.equal(session.webhook.text, 'Stored as WEB-001');
	assert.equal(session.intent.metadata.kazi_ref, 'WEB-001');
	assert.equal(session.intent.metadata.shop, 'blanksbypinkk');
	assert.equal(session.public.amount_total, 4000 + 395);
	const [dashboardOrder] = standIn.dashboard.values();
	assert.match(dashboardOrder.order.message, /HD-01 BLACK, size 2 x 1/);
	assert.equal(standIn.mail.length, 1);
	assert.equal(standIn.mail[0].to[0], 'owner@example.com');
	assert.match(standIn.mail[0].subject, /New order WEB-001: £43\.95/);

	await page.goto(`${SHOP}/admin`);
	await page.getByLabel('Password').fill('wrong-password-here');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.getByText('Wrong password').waitFor();
	await page.getByLabel('Password').fill(ADMIN_PASSWORD);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.getByRole('checkbox', { name: 'Test orders' }).check();
	await page.getByText('Ama Rai · test', { exact: true }).waitFor();
	await page.getByText('Kazi WEB-001 ↗').waitFor();
	await page.getByText('Size 2 × 1', { exact: true }).waitFor();
	await page.getByText('fan@example.com').waitFor();

	await page.getByRole('button', { name: 'Mark sent' }).click();
	await page.getByLabel('Tracking number').fill('AB123456789GB');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.getByRole('button', { name: 'dispatched' }).click();
	await page.getByRole('link', { name: 'AB123456789GB' }).waitFor();
	assert.equal(session.intent.metadata.carrier, 'Royal Mail');
	assert.match(session.intent.metadata.tracking_url, /royalmail\.com.*AB123456789GB/);
	const shipped = standIn.mail.at(-1);
	assert.equal(shipped.to[0], 'ama@example.com');
	assert.match(shipped.text, /Tracking number: AB123456789GB/);

	const csv = await page.evaluate(async () => (await fetch('/api/admin/orders.csv')).text());
	assert.match(csv, /WEB-001,dispatched,Ama Rai,ama@example\.com,HD-01 BLACK 2 x1,40\.00,3\.95,0\.00,43\.95/);

	const replay = await fetch(`${STAND_IN}/pay/${session.public.id}`, { redirect: 'manual' });
	assert.equal(replay.status, 303);
	assert.equal(session.webhook.text, 'Stored as WEB-001');
	assert.equal(standIn.dashboard.size, 1);
	assert.equal(standIn.mail.filter((m) => m.to[0] === 'owner@example.com').length, 1);

	const outsider = await fetch(`${SHOP}/api/admin/orders`);
	assert.equal(outsider.status, 401);
	const forged = await fetch(`${SHOP}/api/stripe-webhook`, { method: 'POST', body: '{}', headers: { 'stripe-signature': 't=1,v1=00' } });
	assert.equal(forged.status, 400);

	assert.deepEqual(errors, []);
});

test('welcome popup asks for an email, then shows the code', async () => {
	const page = await browser.newPage();
	await page.goto(SHOP);
	const dialog = page.getByRole('dialog', { name: '10% off' });
	await dialog.waitFor({ timeout: 8000 });
	await dialog.getByLabel('Email address').fill('popup@example.com');
	await dialog.getByRole('button', { name: 'Get the code' }).click();
	await dialog.getByRole('button', { name: 'Copy code PINKK10' }).waitFor();
	await page.keyboard.press('Escape');
	await page.reload();
	await page.waitForTimeout(5000);
	assert.equal(await page.getByRole('dialog', { name: '10% off' }).count(), 0);
});


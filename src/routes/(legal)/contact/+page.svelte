<script>
	import { business } from '../../../lib/business.js';
	import Detail from '../../../lib/components/Detail.svelte';
</script>

<svelte:head><title>Customer Care | Blanks By Pinkk</title></svelte:head>

<h1>Customer Care</h1>
<p>Questions about a product, an order or your data? Email us at <Detail name="email" />.</p>

<h2>Who we are</h2>
<dl>
	<dt>Trading name</dt>
	<dd><Detail name="tradingName" /></dd>
	{#if business.legalName}
		<dt>Business name</dt>
		<dd><Detail name="legalName" /></dd>
	{/if}
	{#if business.address}
		<dt>Address</dt>
		<dd><Detail name="address" /></dd>
	{/if}
	<dt>Email</dt>
	<dd><Detail name="email" /></dd>
	{#if business.phone}
		<dt>Phone</dt>
		<dd><Detail name="phone" /></dd>
	{/if}
	{#if business.companyNumber}
		<dt>Company number</dt>
		<dd><Detail name="companyNumber" /></dd>
	{/if}
	{#if business.vatNumber}
		<dt>VAT number</dt>
		<dd><Detail name="vatNumber" /></dd>
	{/if}
</dl>

<h2>Complaints</h2>
<p>
	Email us with what happened, your order number if you have one, and how you would like it put
	right. For complaints about how we use your personal data, see our
	<a href="/privacy#complaints">Privacy Policy</a>.
</p>

<script>
	import { business } from '../../../lib/business.js';
	import Detail from '../../../lib/components/Detail.svelte';
</script>

<svelte:head><title>Terms and Conditions | Blanks By Pinkk</title></svelte:head>

<h1>Terms and Conditions</h1>
<p>
	This website is run by {#if business.legalName}<Detail name="legalName" />, trading as
	{/if}Blanks By Pinkk{#if business.address}, of <Detail name="address" />{/if}. By using it you
	agree to these terms.
</p>

<h2>Orders</h2>
<p>
	Online checkout is not open yet, so no order can be placed through this website. Before it opens
	we will add how to order and pay, how to correct mistakes before ordering, and how we confirm your
	order. The sale terms below will apply to orders we accept.
</p>

<h2>Products and prices</h2>
<p>
	We try to show colours and details accurately, but screens differ. The total price, including
	delivery and any taxes or charges, will be shown before you pay. If a price is clearly wrong, we
	will contact you before accepting the order and you can choose not to go ahead.
</p>

<h2>Delivery, cancellation and returns</h2>
<p>
	Our <a href="/delivery">Delivery</a> and <a href="/returns">Returns and Refunds</a> pages form part
	of these terms. They include your 14-day right to cancel and your rights if goods are faulty.
</p>

<h2>Our responsibility to you</h2>
<p>
	If we break these terms, we are responsible for loss or damage you suffer that was a foreseeable
	result. We do not exclude or limit responsibility for death or personal injury caused by
	negligence, for fraud, for your legal rights as a consumer, or for anything else the law does not
	allow us to limit. Goods are sold for personal use, and we are not responsible for business
	losses.
</p>

<h2>Using this website</h2>
<p>
	The Blanks By Pinkk name, logo, text and product photos may not be copied or used commercially
	without permission. Do not misuse the website, for example by trying to disrupt it or gain access
	you have not been given. We may change or pause the website, and cannot promise it will always be
	available.
</p>

<h2>Law and disputes</h2>
<p>
	These terms are governed by the law of England and Wales. If you live in Scotland or Northern
	Ireland, you keep the protection of your local law and can bring a claim in your local courts. If
	something goes wrong, please email <Detail name="email" /> first so we can try to put it right.
</p>

<h2>Changes</h2>
<p>
	We may update these terms. The terms shown when you order are the ones that apply to that order.
</p>

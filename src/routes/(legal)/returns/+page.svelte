<script>
	import { business } from '../../../lib/business.js';
	import Detail from '../../../lib/components/Detail.svelte';
</script>

<svelte:head><title>Returns and Refunds | Blanks By Pinkk</title></svelte:head>

<h1>Returns and Refunds</h1>
<p>
	These rights apply to consumers in the United Kingdom who buy from us online. Nothing on this
	page reduces your legal rights.
</p>

<h2>Changing your mind: 14 days</h2>
<p>
	You can cancel your order at any time up to 14 days after the day you receive it, without giving
	a reason. If an order arrives in several parcels, the 14 days start when you receive the last one.
	You can also cancel before delivery.
</p>
<ol>
	<li>
		Tell us you are cancelling, by email to <Detail name="email" />{#if business.address}
			or by post to <Detail name="address" />{/if}. You can use the form below, but you do not
		have to.
	</li>
	<li>Send the items back within 14 days of telling us.</li>
	<li>Return postage: <Detail name="returnPostage" />.</li>
</ol>

<h2>Your refund</h2>
<p>
	We refund what you paid, including the cost of our standard delivery. If you chose a dearer
	delivery option, we refund only the standard cost. We pay within 14 days of receiving the items
	back, or of you showing us that you have sent them, whichever comes first. If there is nothing to
	return because we have not sent the order, we pay within 14 days of you cancelling. The refund
	goes to the way you paid and has no fee.
</p>
<p>
	You may try an item on as you would in a shop. If it loses value because it was handled more
	than that, for example worn or washed, we may take a reasonable amount off the refund.
</p>

<h2>Faulty or wrong items</h2>
<p>
	Under the Consumer Rights Act 2015, goods must be of satisfactory quality, fit for purpose and as
	described. If they are not:
</p>
<ul>
	<li>within 30 days of receiving them, you can reject them for a full refund;</li>
	<li>after that, you can ask for a repair or replacement;</li>
	<li>
		if a repair or replacement fails or cannot be done, you can have a price reduction, or reject
		the goods for a refund, which may be reduced for use after the first 6 months;
	</li>
	<li>
		in the first 6 months, a fault is treated as having been there when you got the goods unless we
		show otherwise.
	</li>
</ul>
<p>
	You may be able to claim for up to 6 years (5 years in Scotland). We pay the reasonable cost of
	returning faulty or wrongly sent items.
</p>

<h2>Cancellation form</h2>
<blockquote>
	<p>
		To {business.legalName ?? business.tradingName}{#if business.address}, <Detail name="address" />{/if},
		<Detail name="email" />:
	</p>
	<p>
		I/We [*] hereby give notice that I/We [*] cancel my/our [*] contract of sale of the following
		goods [*]:
	</p>
	<p>Ordered on [*] / received on [*]:</p>
	<p>Name of consumer(s):</p>
	<p>Address of consumer(s):</p>
	<p>Signature of consumer(s) (only if this form is notified on paper):</p>
	<p>Date:</p>
	<p>[*] Delete as appropriate.</p>
</blockquote>

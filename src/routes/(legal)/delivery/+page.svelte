<script>
	import Detail from '../../../lib/components/Detail.svelte';
</script>

<svelte:head><title>Delivery | Blanks By Pinkk</title></svelte:head>

<h1>Delivery</h1>
<p>Online checkout is not open yet. This is how delivery will work for orders we accept.</p>

<h2>Where, how much and how long</h2>
<dl>
	<dt>We deliver to</dt>
	<dd><Detail name="deliveryAreas" /></dd>
	<dt>Cost</dt>
	<dd><Detail name="deliveryCost" /></dd>
	<dt>Usual delivery time</dt>
	<dd><Detail name="deliveryTime" /></dd>
</dl>
<p>The total price, including delivery and any taxes or charges, is shown before you pay.</p>

<h2>Late or missing deliveries</h2>
<p>
	Unless we agree a different time with you, we will deliver within 30 days of the order being
	confirmed. If we miss that date, you can ask us to deliver by a new, reasonable deadline, and
	cancel for a full refund if we miss that too. You can cancel straight away if we refuse to
	deliver, or if you told us before ordering that the date was essential.
</p>
<p>
	The goods remain our responsibility until they reach you, or someone you have asked to receive
	them. If your parcel is lost or arrives damaged, tell us at <Detail name="email" />.
</p>

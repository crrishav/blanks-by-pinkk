<script>
	import { business } from '../../../lib/business.js';
	import Detail from '../../../lib/components/Detail.svelte';
</script>

<svelte:head><title>Privacy Policy | Blanks By Pinkk</title></svelte:head>

<h1>Privacy Policy</h1>
<p>
	This explains how personal data is handled under the UK General Data Protection Regulation and the
	Data Protection Act 2018. The data controller is {#if business.legalName}<Detail
			name="legalName"
		/>, trading as {/if}Blanks By Pinkk{#if business.address}, of <Detail name="address" />{/if}.
	Contact us about privacy at <Detail name="email" />.
</p>

<h2>What we collect, and why</h2>
<ul>
	<li>
		<strong>Technical data when you visit:</strong> your IP address, the approximate location it
		suggests, your browser and device, and the pages requested. Our hosting provider processes this
		to deliver the website and keep it secure. Our lawful basis is our legitimate interest in running
		a working, secure website.
	</li>
	<li>
		<strong>Embroidery requests:</strong> your name, email address, phone number if you give it,
		what you want made and any artwork you upload, used to prepare a quote. Our lawful basis is
		taking steps you ask for before a contract.
	</li>
	<li>
		<strong>Orders:</strong> your name, email address, delivery address, phone number if you give
		it, and what you bought. We use this to make, send and support your order. Our lawful basis is
		performing our contract with you. We keep order records to meet tax law, which is also a
		lawful basis. Card details are entered on Stripe's page and never reach us.
	</li>
	<li>
		<strong>Email updates:</strong> if you sign up, your email address and when you signed up, used
		to send you news about new pieces and restocks. Our lawful basis is your consent. You can
		unsubscribe at any time by replying to any of our emails or writing to <Detail name="email" />,
		and we then delete your address from the list.
	</li>
	<li>
		<strong>Messages you send us:</strong> your name, email address and what you write, used to
		answer you. Our lawful basis is our legitimate interest in replying, or taking steps you ask for
		before a contract.
	</li>
</ul>
<p>
	We use no advertising or analytics trackers, we do not sell personal data, and we
	make no automated decisions about you. We will update this policy before any of that changes.
</p>
<p>
	Your cart is saved only in your own browser and is not sent to us. See our
	<a href="/cookies">Cookie Policy</a>.
</p>

<h2>Who receives it</h2>
<p>
	Cloudflare, Inc., a company in the United States, hosts this website. It handles visitor data to provide
	and secure the service, as described in its
	<a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">privacy policy</a>. Our email
	provider handles messages you send us. Stripe processes payments, as described in its
	<a href="https://stripe.com/gb/privacy" rel="noopener">privacy policy</a>. Our garments are made
	by our workshop, Kazi Manufacturing in Kathmandu, Nepal, which receives the order or embroidery
	request details and delivery address it needs to quote for, make and send your order. We may
	also share data where the law requires it.
</p>

<h2>Transfers outside the UK</h2>
<p>
	Data processed by Cloudflare may be transferred to the United States and other countries.
	Cloudflare states that it is certified under the UK Extension to the EU-US Data Privacy Framework, which UK law recognises as
	giving adequate protection to certified organisations. Stripe also transfers data to the United
	States under the same framework and contract terms approved for UK transfers. Order details sent to
	Kazi Manufacturing in Nepal are transferred because it is necessary to perform our contract with
	you.
</p>

<h2>How long we keep it</h2>
<p>
	Messages are kept for as long as needed to deal with them and any follow-up, normally no more than
	two years, unless the law requires longer. Order records are kept for six years after the end of
	the tax year of the order, as UK tax law requires. Email sign-ups are kept until you unsubscribe. Hosting logs are kept for the periods set by Cloudflare.
</p>

<h2>Your rights</h2>
<p>You can ask us to:</p>
<ul>
	<li>give you a copy of your personal data;</li>
	<li>correct it, delete it or limit how we use it;</li>
	<li>transfer data you gave us to you or another organisation;</li>
	<li>stop using it where we rely on legitimate interests (you can object);</li>
	<li>stop sending you marketing, at any time.</li>
</ul>
<p>
	Some rights apply only in certain cases. Email <Detail name="email" />. We normally reply within
	one month, and there is usually no charge.
</p>

<h2 id="complaints">Complaints</h2>
<p>
	If you are unhappy with how we have used your data, email <Detail name="email" /> with the subject
	"Data protection complaint". We will acknowledge it within 30 days, look into it without undue
	delay and tell you the outcome. You can also complain to the UK regulator, the Information
	Commission (ICO), at
	<a href="https://ico.org.uk/make-a-complaint/" rel="noopener">ico.org.uk/make-a-complaint</a>.
</p>

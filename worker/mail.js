/**
 * Email through Resend. Needs `RESEND_API_KEY` and `MAIL_FROM` (an address on a domain verified
 * in Resend, such as `Blanks By Pinkk <orders@blanksbypinkk.com>`). Without them nothing is sent
 * and callers are told so; nothing else depends on email going out.
 */
export const mailReady = (env) => Boolean(env.RESEND_API_KEY && env.MAIL_FROM);

export async function sendMail(env, { to, subject, text, replyTo }) {
	if (!mailReady(env)) return false;
	const response = await fetch(`${env.RESEND_API || 'https://api.resend.com'}/emails`, {
		method: 'POST',
		headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
		body: JSON.stringify({
			from: env.MAIL_FROM,
			to: [to],
			subject,
			text,
			...(replyTo ? { reply_to: replyTo } : {})
		})
	});
	if (!response.ok) throw new Error(`Resend ${response.status}: ${await response.text()}`);
	return true;
}

export async function sendMail({ to, subject, text }) {
  console.log(`[mail] to=${to} subject="${subject}"\n${text}\n`);
}
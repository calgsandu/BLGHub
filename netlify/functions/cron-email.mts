// Replaces the Vercel cron from vercel.json (daily 09:00 UTC).
export default async () => {
  const res = await fetch(`${process.env.URL}/api/cron/email`, {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  console.log("cron/email", res.status);
};

export const config = { schedule: "0 9 * * *" };

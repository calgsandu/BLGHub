// Reîncearcă emailurile picate și trimite anunțurile de check-in.
export default async () => {
  const res = await fetch(`${process.env.URL}/api/cron/email`, {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  console.log("cron/email", res.status);
};

// Check-in-ul stă deschis 45 de minute, deci o rulare pe zi l-ar rata mereu. Noaptea
// (21–06 UTC) nu rulează: fiecare rulare trezește baza Neon, care se plătește la consum.
export const config = { schedule: "*/30 6-20 * * *" };

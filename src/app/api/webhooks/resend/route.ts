import { NextResponse } from "next/server";
import { logEmailFailure } from "../../../lib/email/events";
import { projectResendEvent, verifyResendWebhook } from "../../../lib/email/webhook";

export async function POST(request: Request) {
  const id = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp");
  const signature = request.headers.get("svix-signature");
  if (!id || !timestamp || !signature || !process.env.RESEND_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json({ error: "Invalid webhook" }, { status: 400 });
  }

  const payload = await request.text();
  let event;
  try {
    event = verifyResendWebhook(payload, { id, timestamp, signature });
  } catch {
    return NextResponse.json({ error: "Invalid webhook" }, { status: 400 });
  }
  try {
    await projectResendEvent(event, { svixId: id });
    return NextResponse.json({ received: true });
  } catch (error) {
    logEmailFailure(error);
    return NextResponse.json({ error: "Try again" }, { status: 500 });
  }
}

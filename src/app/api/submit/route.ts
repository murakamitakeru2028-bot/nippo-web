import { NextRequest, NextResponse } from "next/server";
import { appendToSheet } from "@/lib/google-sheets";
import { addCalendarEvents } from "@/lib/google-calendar";
import { postToSlack } from "@/lib/slack";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { date, tasks, reflection } = body;

    // 3サービスに並列送信
    await Promise.all([
      appendToSheet(date, tasks, reflection),
      addCalendarEvents(date, tasks),
      postToSlack(date, tasks, reflection),
    ]);

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "不明なエラー";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

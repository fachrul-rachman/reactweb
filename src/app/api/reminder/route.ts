import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!process.env.N8N_WEBHOOK_URL) {
      return NextResponse.json(
        { error: "Missing N8N_WEBHOOK_URL env" },
        { status: 500 }
      );
    }

    // Panggil webhook n8n
    const res = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));

    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      data,
    });
  } catch (err: any) {
    console.error("Reminder API error:", err);
    return NextResponse.json(
      { error: "Failed to send reminder" },
      { status: 500 }
    );
  }
}

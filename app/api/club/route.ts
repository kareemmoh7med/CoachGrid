import { NextResponse } from "next/server";
import { getClub } from "@/lib/cf";
import { cleanHandles } from "@/lib/handles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<NextResponse> {
  const body = (await req.json().catch(() => ({}))) as { handles?: unknown };
  const handles = cleanHandles(body.handles);
  if (!handles) return NextResponse.json({ error: "أدخل من 1 إلى 30 handle صالحًا (حروف وأرقام و _ - . فقط)." }, { status: 400 });
  try {
    return NextResponse.json(await getClub(handles));
  } catch {
    return NextResponse.json({ error: "تعذّر تحليل النادي الآن، حاول بعد قليل." }, { status: 503 });
  }
}

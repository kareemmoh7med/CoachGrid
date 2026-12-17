import { NextResponse } from "next/server";
import { buildTeams } from "@/lib/analyze";
import { getClub } from "@/lib/cf";
import { cleanHandles } from "@/lib/handles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<NextResponse> {
  const body = (await req.json().catch(() => ({}))) as { handles?: unknown };
  const handles = cleanHandles(body.handles);
  if (!handles) return NextResponse.json({ error: "أدخل من 1 إلى 30 handle صالحًا." }, { status: 400 });
  try {
    const club = await getClub(handles);
    if (club.students.length < 3) return NextResponse.json({ error: "نحتاج 3 طلاب على الأقل لتكوين فريق." }, { status: 422 });
    return NextResponse.json({ ...buildTeams(club.students), club });
  } catch {
    return NextResponse.json({ error: "تعذّر تكوين الفرق الآن، حاول بعد قليل." }, { status: 503 });
  }
}

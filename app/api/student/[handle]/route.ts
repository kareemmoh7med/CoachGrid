import { NextResponse } from "next/server";
import { getStudent } from "@/lib/cf";
import { isHandle } from "@/lib/handles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(_req: Request, { params }: { params: { handle: string } }): Promise<NextResponse> {
  const handle = decodeURIComponent(params.handle);
  if (!isHandle(handle)) return NextResponse.json({ error: "الـ handle غير صالح." }, { status: 400 });
  try {
    return NextResponse.json(await getStudent(handle));
  } catch (e) {
    const notFound = e instanceof Error && e.message === "NOT_FOUND";
    return NextResponse.json(
      { error: notFound ? "لم يتم العثور على هذا الـ handle في Codeforces." : "Codeforces غير متاح الآن ولا توجد نسخة محفوظة لهذا الطالب." },
      { status: notFound ? 404 : 503 },
    );
  }
}

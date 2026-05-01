import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateUser } from "@/lib/current-user";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const REPORT_THRESHOLD = 5;

const bodySchema = z.object({
  locationId: z.string().min(1),
  reason: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  const { user } = await getOrCreateUser();
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const location = await prisma.location.findUnique({ where: { id: parsed.data.locationId } });
  if (!location) {
    return NextResponse.json({ error: "location_not_found" }, { status: 404 });
  }

  await prisma.report.create({
    data: {
      locationId: parsed.data.locationId,
      userId: user.id,
      reason: parsed.data.reason ?? null,
    },
  });

  const reportCount = await prisma.report.count({
    where: { locationId: parsed.data.locationId },
  });

  if (reportCount >= REPORT_THRESHOLD && location.active) {
    await prisma.location.update({
      where: { id: location.id },
      data: { active: false },
    });
  }

  return NextResponse.json({ ok: true });
}

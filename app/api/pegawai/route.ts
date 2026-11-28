import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });

  const url = new URL(request.url);
  const search = url.searchParams.get('search')?.trim() ?? '';
  const rank = url.searchParams.get('rank')?.trim() ?? '';
  const position = url.searchParams.get('position')?.trim() ?? '';
  const distinct = url.searchParams.get('distinct')?.trim() ?? '';

  // If client asks for distinct values for dropdowns
  if (distinct) {
    const fields = distinct.split(',').map(f => f.trim());
    const result: any = {};
    if (fields.includes('rank')) {
      const ranks = await prisma.performanceReport.findMany({
        select: { rank: true },
        distinct: ['rank'],
      });
      result.ranks = ranks.map(r => r.rank).filter(Boolean);
    }
    if (fields.includes('position')) {
      const positions = await prisma.performanceReport.findMany({
        select: { position: true },
        distinct: ['position'],
      });
      result.positions = positions.map(p => p.position).filter(Boolean);
    }
    return NextResponse.json(result);
  }

  const where: any = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { nip: { contains: search } },
    ];
  }

  const employees = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      nip: true,
      department: true,
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json(
    employees.map(e => ({
      id: e.id,
      name: e.name,
      nip: e.nip,
      rank: '-',
      position: e.department || '-',
    }))
  );
}

// POST, PUT, DELETE remain unchanged (omitted for brevity)

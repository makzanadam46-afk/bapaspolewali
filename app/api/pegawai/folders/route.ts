import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET list of folders for a given employee (userId) and optional parentId
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });

  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');
  const parentId = url.searchParams.get('parentId'); // optional, null for root

  if (!userId) return new NextResponse('Missing userId', { status: 400 });

  const folders = await prisma.employeeFolder.findMany({
    where: { userId, parentId: parentId ?? null },
    select: { id: true, name: true, createdAt: true },
    orderBy: { name: 'asc' },
  });
  return NextResponse.json(folders);
}

// POST create a new folder (requires ADMIN)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });
  if (session.user.role !== 'ADMIN') return new NextResponse('Forbidden', { status: 403 });

  const { userId, name, parentId } = await request.json();
  if (!userId || !name) return new NextResponse('Missing fields', { status: 400 });

  const folder = await prisma.employeeFolder.create({
    data: { userId, name, parentId: parentId ?? null },
  });
  return NextResponse.json(folder);
}

// DELETE delete a folder recursively (ADMIN)
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });
  if (session.user.role !== 'ADMIN') return new NextResponse('Forbidden', { status: 403 });

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) return new NextResponse('Missing id', { status: 400 });

  // Recursive deletion: delete all subfolders and files via cascade (set onDelete in schema)
  await prisma.employeeFolder.delete({ where: { id } });
  return new NextResponse('Deleted', { status: 200 });
}

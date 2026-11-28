import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { saveBuffer, deleteStoredFile } from '@/lib/storage';

// Allowed mime types and extensions
const ALLOWED_MIME = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/jpg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

// GET list files for a user (and optional folder)
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });

  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');
  const folderId = url.searchParams.get('folderId'); // can be null for root
  if (!userId) return new NextResponse('Missing userId', { status: 400 });

  const files = await prisma.employeeFile.findMany({
    where: { userId, folderId: folderId ?? null },
    select: {
      id: true,
      originalName: true,
      storagePath: true,
      mimeType: true,
      size: true,
      uploadedAt: true,
    },
    orderBy: { uploadedAt: 'desc' },
  });
  return NextResponse.json(files);
}

// POST upload one or many files (ADMIN only)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });
  if (session.user.role !== 'ADMIN') return new NextResponse('Forbidden', { status: 403 });

  const form = await request.formData();
  const userId = form.get('userId')?.toString();
  const folderId = form.get('folderId')?.toString() ?? null;
  if (!userId) return new NextResponse('Missing userId', { status: 400 });

  const files = form.getAll('files') as (Blob & { name?: string })[];
  if (files.length > 10) {
    return new NextResponse('Maximum 10 files allowed', { status: 400 });
  }

  // Resolve employee NIP for directory naming
  const employee = await prisma.user.findUnique({ where: { id: userId }, select: { nip: true } });
  if (!employee) return new NextResponse('Employee not found', { status: 404 });

  const createdFiles = [];
  for (const file of files) {
    const mime = file.type;
    if (!ALLOWED_MIME.includes(mime)) {
      return new NextResponse(`Unsupported file type: ${mime}`, { status: 400 });
    }
    const originalName = file.name || 'dokumen.pdf';
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const storagePath = await saveBuffer(buffer, originalName, `pegawai/${employee.nip}`, mime);

    const created = await prisma.employeeFile.create({
      data: {
        originalName,
        storagePath,
        mimeType: mime,
        size: buffer.length,
        userId,
        folderId: folderId ?? undefined,
      },
    });
    createdFiles.push(created);
  }
  return NextResponse.json(createdFiles);
}

// PUT rename a file (ADMIN only)
export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });
  if (session.user.role !== 'ADMIN') return new NextResponse('Forbidden', { status: 403 });

  const { id, newName } = await request.json();
  if (!id || !newName) return new NextResponse('Missing id or newName', { status: 400 });

  const fileRecord = await prisma.employeeFile.findUnique({ where: { id } });
  if (!fileRecord) return new NextResponse('File not found', { status: 404 });

  // Update only metadata, keep physical file unchanged (optional: rename on disk)
  const updated = await prisma.employeeFile.update({
    where: { id },
    data: { originalName: newName },
  });
  return NextResponse.json(updated);
}

// DELETE remove a file (ADMIN only)
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse('Unauthorized', { status: 401 });
  if (session.user.role !== 'ADMIN') return new NextResponse('Forbidden', { status: 403 });

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) return new NextResponse('Missing id', { status: 400 });

  const fileRecord = await prisma.employeeFile.findUnique({ where: { id } });
  if (!fileRecord) return new NextResponse('File not found', { status: 404 });

  // Delete physical file
  await deleteStoredFile(fileRecord.storagePath);

  await prisma.employeeFile.delete({ where: { id } });
  return new NextResponse('Deleted', { status: 200 });
}

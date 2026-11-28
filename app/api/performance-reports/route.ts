import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import { saveBuffer, deleteStoredFile } from '@/lib/storage';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search')?.trim() || '';
  const rank = searchParams.get('rank')?.trim() || '';
  const position = searchParams.get('position')?.trim() || '';

  const where: any = {};
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { rank: { contains: search } },
      { position: { contains: search } },
    ];
  }
  if (rank) where.rank = rank;
  if (position) where.position = position;

  const reports = await prisma.performanceReport.findMany({
    where,
    select: { id: true, title: true, rank: true, position: true, documentUrl: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(reports);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const form = await request.formData();
  const title = form.get('title')?.toString();
  const rank = form.get('rank')?.toString() || null;
  const position = form.get('position')?.toString() || null;

  // Support 'document' or 'files'
  let files = form.getAll('document') as (Blob & { name?: string })[];
  if (!files || files.length === 0) {
    files = form.getAll('files') as (Blob & { name?: string })[];
  }

  // Filter valid files
  files = files.filter(f => f && typeof f.size === 'number' && f.size > 0);

  if (!title || files.length === 0) {
    return new NextResponse('Judul dan berkas dokumen diperlukan', { status: 400 });
  }

  if (files.length > 10) {
    return new NextResponse('Maksimum 10 berkas dokumen yang dapat diunggah sekaligus', { status: 400 });
  }

  const uploadedFileList = [];
  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const originalName = file.name || 'dokumen.pdf';
    const fileUrl = await saveBuffer(buffer, originalName, 'performance', file.type);

    uploadedFileList.push({
      name: originalName,
      url: fileUrl,
      size: buffer.length,
      uploadedAt: new Date().toISOString(),
    });
  }

  // Store all uploaded files in a single performance report entry as JSON
  const report = await prisma.performanceReport.create({
    data: {
      title,
      rank,
      position,
      documentUrl: JSON.stringify(uploadedFileList),
      userId: session.user.id,
    },
  });

  return NextResponse.json(report);
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return new NextResponse('Forbidden', { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return new NextResponse('Missing id', { status: 400 });
  }
  const report = await prisma.performanceReport.findUnique({ where: { id } });
  if (!report) {
    return new NextResponse('Not found', { status: 404 });
  }

  // Remove physical files
  if (report.documentUrl) {
    try {
      if (report.documentUrl.startsWith('[')) {
        const fileList = JSON.parse(report.documentUrl);
        if (Array.isArray(fileList)) {
          for (const item of fileList) {
            const itemUrl = typeof item === 'string' ? item : item?.url;
            if (itemUrl) {
              await deleteStoredFile(itemUrl);
            }
          }
        }
      } else {
        await deleteStoredFile(report.documentUrl);
      }
    } catch {}
  }

  await prisma.performanceReport.delete({ where: { id } });
  return new NextResponse('Deleted', { status: 200 });
}

function parseExistingDocuments(docStr: string | null | undefined): any[] {
  if (!docStr) return [];
  if (docStr.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(docStr);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  const name = docStr.split('/').pop() || 'Dokumen';
  return [{ name, url: docStr }];
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return new NextResponse('Forbidden: Hanya admin yang dapat mengubah atau menambah berkas dokumen', { status: 403 });
  }

  const contentType = request.headers.get('content-type') || '';

  // 1. Penambahan Berkas File Baru (FormData)
  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    const id = form.get('id')?.toString();
    const action = form.get('action')?.toString() || 'add_files';

    if (!id) {
      return new NextResponse('ID data pegawai wajib disertakan', { status: 400 });
    }

    const report = await prisma.performanceReport.findUnique({ where: { id } });
    if (!report) {
      return new NextResponse('Data pegawai tidak ditemukan', { status: 404 });
    }

    if (action === 'add_files') {
      let files = form.getAll('document') as (Blob & { name?: string })[];
      if (!files || files.length === 0) {
        files = form.getAll('files') as (Blob & { name?: string })[];
      }
      files = files.filter(f => f && typeof f.size === 'number' && f.size > 0);

      if (files.length === 0) {
        return new NextResponse('Pilih minimal 1 file dokumen untuk ditambahkan', { status: 400 });
      }

      const currentFiles = parseExistingDocuments(report.documentUrl);
      const newFiles = [];

      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const originalName = file.name || 'dokumen.pdf';
        const fileUrl = await saveBuffer(buffer, originalName, 'performance', file.type);

        newFiles.push({
          name: originalName,
          url: fileUrl,
          size: buffer.length,
          uploadedAt: new Date().toISOString(),
        });
      }

      const updatedFileList = [...currentFiles, ...newFiles];

      const updated = await prisma.performanceReport.update({
        where: { id },
        data: {
          documentUrl: JSON.stringify(updatedFileList),
        },
      });

      return NextResponse.json(updated);
    }
  }

  // 2. Penghapusan Satuan Berkas (JSON body)
  try {
    const body = await request.json();
    const { id, action, fileUrl } = body;

    if (!id) {
      return new NextResponse('ID data pegawai wajib disertakan', { status: 400 });
    }

    const report = await prisma.performanceReport.findUnique({ where: { id } });
    if (!report) {
      return new NextResponse('Data pegawai tidak ditemukan', { status: 404 });
    }

    if (action === 'delete_file') {
      if (!fileUrl) {
        return new NextResponse('URL berkas wajib disertakan', { status: 400 });
      }

      const currentFiles = parseExistingDocuments(report.documentUrl);
      const filteredFiles = currentFiles.filter((item: any) => {
        const url = typeof item === 'string' ? item : item?.url;
        return url !== fileUrl;
      });

      // Hapus file fisik dari disk atau Supabase Storage
      await deleteStoredFile(fileUrl);

      const updated = await prisma.performanceReport.update({
        where: { id },
        data: {
          documentUrl: JSON.stringify(filteredFiles),
        },
      });

      return NextResponse.json(updated);
    }
  } catch {
    return new NextResponse('Format permintaan tidak valid', { status: 400 });
  }

  return new NextResponse('Aksi tidak didukung', { status: 400 });
}

export const PUT = PATCH;

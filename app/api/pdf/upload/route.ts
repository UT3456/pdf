import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/supabase/types'

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        },
      },
    }
  )

  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }
  if (file.type !== 'application/pdf') {
    return NextResponse.json({ error: 'File must be a PDF' }, { status: 400 })
  }
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: 'File must be under 10MB' }, { status: 400 })
  }

  const documentId = crypto.randomUUID()
  const userId = session.user.id
  const storagePath = `${userId}/${documentId}.pdf`

  const fileBuffer = await file.arrayBuffer()

  // Upload PDF to storage
  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(storagePath, fileBuffer, { contentType: 'application/pdf', upsert: false })

  if (uploadError) {
    console.error('[Upload] Storage error:', uploadError)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }

  // Get page count using pdfjs-dist (no canvas rendering in server context)
  let pageCount = 1
  try {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const pdfDoc = await getDocument({ data: fileBuffer }).promise
    pageCount = pdfDoc.numPages
    await pdfDoc.destroy()
  } catch (err) {
    console.error('[Upload] PDF page count error:', err)
  }

  // Insert document record
  const { error: dbError } = await supabase.from('documents').insert({
    id: documentId,
    user_id: userId,
    file_name: file.name,
    storage_path: storagePath,
    page_count: pageCount,
    thumbnail_url: null,
  })

  if (dbError) {
    console.error('[Upload] DB error:', dbError)
    await supabase.storage.from('documents').remove([storagePath])
    return NextResponse.json({ error: 'Failed to save document record' }, { status: 500 })
  }

  return NextResponse.json({ documentId, pageCount, thumbnailUrl: null })
}

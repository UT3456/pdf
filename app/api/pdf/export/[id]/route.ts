import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/supabase/types'
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib'

type RouteContext = { params: Promise<{ id: string }> }

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  }
}

export async function GET(request: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params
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

  // Verify ownership
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('*')
    .eq('id', id)
    .eq('user_id', session.user.id)
    .single()

  if (docError || !doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  // Download original PDF
  const { data: pdfBlob, error: downloadError } = await supabase.storage
    .from('documents')
    .download(doc.storage_path)

  if (downloadError || !pdfBlob) {
    return NextResponse.json({ error: 'Failed to download original PDF' }, { status: 500 })
  }

  const pdfBytes = await pdfBlob.arrayBuffer()
  const pdfDoc = await PDFDocument.load(pdfBytes)
  const pages = pdfDoc.getPages()

  // Fetch all edits
  const { data: edits } = await supabase
    .from('edits')
    .select('*')
    .eq('document_id', id)

  const editMap = new Map<number, Record<string, unknown>>()
  for (const edit of edits ?? []) {
    editMap.set(edit.page_num, edit.canvas_json as Record<string, unknown>)
  }

  // Embed standard fonts
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique)
  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman)
  const courier = await pdfDoc.embedFont(StandardFonts.Courier)

  const CANVAS_WIDTH = 595
  const CANVAS_HEIGHT = 842

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    const pageNum = pageIdx + 1
    const canvasJson = editMap.get(pageNum)
    if (!canvasJson) continue

    const pdfPage = pages[pageIdx]
    const { width: pdfW, height: pdfH } = pdfPage.getSize()

    const scaleX = pdfW / CANVAS_WIDTH
    const scaleY = pdfH / CANVAS_HEIGHT

    // Blank the page
    pdfPage.drawRectangle({
      x: 0,
      y: 0,
      width: pdfW,
      height: pdfH,
      color: rgb(1, 1, 1),
    })

    const objects = (canvasJson.objects as unknown[]) ?? []

    for (const rawObj of objects) {
      const obj = rawObj as Record<string, unknown>
      const type = obj.type as string
      const left = ((obj.left as number) ?? 0) * scaleX
      const top = ((obj.top as number) ?? 0) * scaleY
      const pdfY = pdfH - top

      if (type === 'i-text' || type === 'text') {
        const text = (obj.text as string) ?? ''
        if (!text.trim()) continue

        const fontSize = ((obj.fontSize as number) ?? 12) * Math.min(scaleX, scaleY)
        const fillHex = (obj.fill as string) ?? '#000000'
        const { r, g, b } = hexToRgb(fillHex)
        const fontWeight = obj.fontWeight as string
        const fontStyle = obj.fontStyle as string

        let font = helvetica
        if (fontWeight === 'bold') font = helveticaBold
        else if (fontStyle === 'italic') font = helveticaOblique

        pdfPage.drawText(text, {
          x: left,
          y: pdfY - fontSize,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          rotate: degrees(-(obj.angle as number ?? 0)),
        })
      } else if (type === 'rect') {
        const w = ((obj.width as number) ?? 0) * (obj.scaleX as number ?? 1) * scaleX
        const h = ((obj.height as number) ?? 0) * (obj.scaleY as number ?? 1) * scaleY
        const fillColor = obj.fill && obj.fill !== 'transparent' && obj.fill !== ''
          ? hexToRgb(obj.fill as string)
          : null
        const strokeColor = obj.stroke ? hexToRgb(obj.stroke as string) : null
        const strokeWidth = ((obj.strokeWidth as number) ?? 1) * Math.min(scaleX, scaleY)

        pdfPage.drawRectangle({
          x: left,
          y: pdfY - h,
          width: w,
          height: h,
          ...(fillColor ? { color: rgb(fillColor.r, fillColor.g, fillColor.b) } : {}),
          ...(strokeColor ? {
            borderColor: rgb(strokeColor.r, strokeColor.g, strokeColor.b),
            borderWidth: strokeWidth,
          } : {}),
        })
      } else if (type === 'ellipse' || type === 'circle') {
        const rx = ((obj.rx as number) ?? (obj.radius as number) ?? 10) * (obj.scaleX as number ?? 1) * scaleX
        const ry = ((obj.ry as number) ?? (obj.radius as number) ?? 10) * (obj.scaleY as number ?? 1) * scaleY
        const strokeColor = obj.stroke ? hexToRgb(obj.stroke as string) : null
        const strokeWidth = ((obj.strokeWidth as number) ?? 1) * Math.min(scaleX, scaleY)

        pdfPage.drawEllipse({
          x: left + rx,
          y: pdfY - ry,
          xScale: rx,
          yScale: ry,
          ...(strokeColor ? {
            borderColor: rgb(strokeColor.r, strokeColor.g, strokeColor.b),
            borderWidth: strokeWidth,
          } : {}),
        })
      } else if (type === 'line') {
        const x1 = ((obj.x1 as number) ?? 0) * scaleX + left
        const y1 = pdfH - ((obj.y1 as number) ?? 0) * scaleY - top
        const x2 = ((obj.x2 as number) ?? 0) * scaleX + left
        const y2 = pdfH - ((obj.y2 as number) ?? 0) * scaleY - top
        const strokeColor = obj.stroke ? hexToRgb(obj.stroke as string) : { r: 0, g: 0, b: 0 }
        const strokeWidth = ((obj.strokeWidth as number) ?? 1) * Math.min(scaleX, scaleY)

        pdfPage.drawLine({
          start: { x: x1, y: y1 },
          end: { x: x2, y: y2 },
          color: rgb(strokeColor.r, strokeColor.g, strokeColor.b),
          thickness: strokeWidth,
        })
      }
    }
  }

  const modifiedBytes = await pdfDoc.save()
  const fileName = `${doc.file_name.replace('.pdf', '')}-edited.pdf`
  const buffer = Buffer.from(modifiedBytes)

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    },
  })
}

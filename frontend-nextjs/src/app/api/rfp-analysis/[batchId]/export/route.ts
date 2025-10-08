import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  request: Request,
  { params }: { params: { batchId: string } }
) {
  try {
    // Get user session
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const batchId = parseInt(params.batchId)
    if (isNaN(batchId)) {
      return NextResponse.json(
        { error: "Invalid batch ID" },
        { status: 400 }
      )
    }

    // Get format from query params (default to csv)
    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') || 'csv'

    // Get batch details
    const batch = await prisma.$queryRaw`
      SELECT * FROM rfp_analysis_batches 
      WHERE id = ${batchId} AND user_id = ${session.user.id}
      LIMIT 1
    ` as any[]

    if (batch.length === 0) {
      return NextResponse.json(
        { error: "Batch not found" },
        { status: 404 }
      )
    }

    const batchData = batch[0]

    // Get all answers with questions
    const answers = await prisma.$queryRaw`
      SELECT 
        a.answer_text,
        a.documents_used,
        q.question_text,
        q.question_order,
        q.category
      FROM rfp_analysis_answers a
      JOIN rfp_analysis_questions q ON a.question_id = q.id
      WHERE a.batch_id = ${batchId}
      ORDER BY q.question_order ASC
    ` as any[]

    if (format === 'csv') {
      // Generate CSV
      const documentList = Array.isArray(batchData.document_snapshot) 
        ? batchData.document_snapshot.map((doc: any) => doc.fileName).join('; ')
        : ''

      let csv = 'RFP BID ANALYSIS REPORT\n\n'
      csv += `Batch Name:,${batchData.batch_name}\n`
      csv += `Created:,${new Date(batchData.created_at).toLocaleString()}\n`
      csv += `Status:,${batchData.status}\n`
      csv += `Documents Used:,${documentList}\n\n`

      if (batchData.overall_summary) {
        csv += `Overall Summary:\n"${batchData.overall_summary.replace(/"/g, '""')}"\n\n`
      }

      csv += 'Category,Question,Answer,Documents Referenced\n'
      
      answers.forEach((answer: any) => {
        const category = answer.category || ''
        const question = answer.question_text.replace(/"/g, '""')
        const answerText = answer.answer_text.replace(/"/g, '""')
        const docsUsed = answer.documents_used || 0
        
        csv += `"${category}","${question}","${answerText}",${docsUsed}\n`
      })

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="rfp-analysis-${batchId}-${Date.now()}.csv"`
        }
      })

    } else if (format === 'json') {
      // Generate JSON
      const exportData = {
        batchName: batchData.batch_name,
        createdAt: batchData.created_at,
        completedAt: batchData.completed_at,
        status: batchData.status,
        documentSnapshot: batchData.document_snapshot,
        overallSummary: batchData.overall_summary,
        questionsAndAnswers: answers.map((answer: any) => ({
          category: answer.category,
          question: answer.question_text,
          answer: answer.answer_text,
          documentsUsed: answer.documents_used
        }))
      }

      return new NextResponse(JSON.stringify(exportData, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="rfp-analysis-${batchId}-${Date.now()}.json"`
        }
      })

    } else {
      return NextResponse.json(
        { error: "Unsupported format. Use 'csv' or 'json'" },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error("Export RFP analysis error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to export analysis" 
      },
      { status: 500 }
    )
  }
}


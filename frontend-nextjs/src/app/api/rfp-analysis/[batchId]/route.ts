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
        a.id,
        a.answer_text,
        a.documents_used,
        a.confidence_score,
        a.metadata,
        a.created_at,
        q.id as question_id,
        q.question_text,
        q.question_order,
        q.category
      FROM rfp_analysis_answers a
      JOIN rfp_analysis_questions q ON a.question_id = q.id
      WHERE a.batch_id = ${batchId}
      ORDER BY q.question_order ASC
    ` as any[]

    // Transform the results
    const transformedAnswers = answers.map(answer => ({
      id: answer.id,
      questionId: answer.question_id,
      questionText: answer.question_text,
      questionOrder: answer.question_order,
      category: answer.category,
      answerText: answer.answer_text,
      documentsUsed: answer.documents_used,
      confidenceScore: answer.confidence_score,
      metadata: answer.metadata,
      createdAt: answer.created_at
    }))

    return NextResponse.json({
      success: true,
      data: {
        id: batchData.id,
        batchName: batchData.batch_name,
        status: batchData.status,
        totalQuestions: batchData.total_questions,
        completedQuestions: batchData.completed_questions,
        documentSnapshot: batchData.document_snapshot,
        overallSummary: batchData.overall_summary,
        createdAt: batchData.created_at,
        startedProcessingAt: batchData.started_processing_at,
        completedAt: batchData.completed_at,
        errorMessage: batchData.error_message,
        answers: transformedAnswers,
        progressPercentage: batchData.total_questions > 0 
          ? Math.round((batchData.completed_questions / batchData.total_questions) * 100) 
          : 0
      }
    })

  } catch (error) {
    console.error("Get RFP analysis details error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to fetch analysis details" 
      },
      { status: 500 }
    )
  }
}


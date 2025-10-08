import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    // Get user session
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    // Get all batches for the user
    const batches = await prisma.$queryRaw`
      SELECT 
        id,
        batch_name,
        status,
        total_questions,
        completed_questions,
        document_snapshot,
        created_at,
        started_processing_at,
        completed_at,
        error_message
      FROM rfp_analysis_batches 
      WHERE user_id = ${session.user.id}
      ORDER BY created_at DESC
    ` as any[]

    // Transform the results
    const transformedBatches = batches.map(batch => ({
      id: batch.id,
      batchName: batch.batch_name,
      status: batch.status,
      totalQuestions: batch.total_questions,
      completedQuestions: batch.completed_questions,
      documentCount: Array.isArray(batch.document_snapshot) ? batch.document_snapshot.length : 0,
      createdAt: batch.created_at,
      startedProcessingAt: batch.started_processing_at,
      completedAt: batch.completed_at,
      errorMessage: batch.error_message,
      progressPercentage: batch.total_questions > 0 
        ? Math.round((batch.completed_questions / batch.total_questions) * 100) 
        : 0
    }))

    return NextResponse.json({
      success: true,
      data: transformedBatches
    })

  } catch (error) {
    console.error("Get RFP analyses error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to fetch analysis batches" 
      },
      { status: 500 }
    )
  }
}


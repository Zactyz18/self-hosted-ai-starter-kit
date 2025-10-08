import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(request: Request) {
  try {
    // Get user session
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const { batchName } = await request.json()

    // Get all user's documents
    const documents = await prisma.document.findMany({
      where: {
        userId: session.user.id
      },
      select: {
        id: true,
        fileId: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        processingStatus: true,
        chunksCreated: true,
        vectorCount: true,
        uploadTime: true
      }
    })

    // Check if user has any documents
    if (documents.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          error: "No documents found. Please upload documents before creating an analysis." 
        },
        { status: 400 }
      )
    }

    // Check if all documents are completed
    const processingDocuments = documents.filter(
      doc => doc.processingStatus !== 'completed'
    )

    if (processingDocuments.length > 0) {
      return NextResponse.json(
        { 
          success: false,
          error: `${processingDocuments.length} document(s) are still processing. Please wait for all documents to complete before creating an analysis.`,
          processingCount: processingDocuments.length
        },
        { status: 400 }
      )
    }

    // Check if there's already a batch processing for this user
    const existingBatch = await prisma.$queryRaw`
      SELECT * FROM rfp_analysis_batches 
      WHERE user_id = ${session.user.id} 
      AND status IN ('queued', 'processing') 
      LIMIT 1
    ` as any[]

    if (existingBatch.length > 0) {
      return NextResponse.json(
        { 
          success: false,
          error: "You already have an analysis in progress. Please wait for it to complete before creating a new one.",
          existingBatchId: existingBatch[0].id
        },
        { status: 400 }
      )
    }

    // Create document snapshot
    const documentSnapshot = documents.map(doc => ({
      id: doc.id,
      fileId: doc.fileId,
      fileName: doc.fileName,
      fileType: doc.fileType,
      fileSize: doc.fileSize,
      chunksCreated: doc.chunksCreated,
      vectorCount: doc.vectorCount,
      uploadTime: doc.uploadTime
    }))

    // Generate batch name if not provided
    const userBatchCount = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM rfp_analysis_batches 
      WHERE user_id = ${session.user.id}
    ` as any[]
    
    const count = parseInt(userBatchCount[0]?.count || '0')
    const finalBatchName = batchName?.trim() || `Analysis Batch ${count + 1}`

    // Create batch record
    const batch = await prisma.$queryRaw`
      INSERT INTO rfp_analysis_batches 
      (user_id, batch_name, status, total_questions, completed_questions, document_snapshot, created_at) 
      VALUES (
        ${session.user.id},
        ${finalBatchName},
        'queued',
        25,
        0,
        ${JSON.stringify(documentSnapshot)}::jsonb,
        NOW()
      )
      RETURNING *
    ` as any[]

    return NextResponse.json({
      success: true,
      message: "Analysis queued successfully",
      batchId: batch[0].id,
      batchName: finalBatchName,
      documentCount: documents.length
    })

  } catch (error) {
    console.error("Create RFP analysis error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to create analysis batch" 
      },
      { status: 500 }
    )
  }
}


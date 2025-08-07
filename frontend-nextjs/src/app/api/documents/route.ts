import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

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

    // Try to forward to n8n webhook with user_id as query parameter
    try {
      const n8nResponse = await fetch(`http://n8n:5678/webhook/document-status?user_id=${session.user.id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(5000) // 5 second timeout
      })

      if (!n8nResponse.ok) {
        throw new Error(`n8n request failed: ${n8nResponse.status}`)
      }

      const result = await n8nResponse.json()
      
      // Handle both array response and object response from n8n
      if (Array.isArray(result)) {
        // Filter documents by user_id since n8n workflow doesn't filter properly
        const userDocuments = result.filter(doc => doc.user_id === session.user.id)
        
        // Transform n8n data format to match frontend interface
        const transformedDocuments = userDocuments.map(doc => ({
          id: doc.id,
          file_id: doc.file_id,
          fileName: doc.file_name || doc.fileName || 'Unknown File',
          fileType: doc.file_type || doc.fileType || 'application/octet-stream',
          fileSize: doc.file_size || doc.fileSize || 0,
          filePath: doc.file_path || doc.filePath || '',
          uploadTime: doc.upload_time || doc.uploadTime || new Date().toISOString(),
          lastUpdated: doc.updated_at || doc.lastUpdated || new Date().toISOString(),
          processingStatus: doc.processing_status || doc.processingStatus || 'uploaded',
          statusDetails: doc.error_message || doc.statusDetails || '',
          chunksCreated: doc.chunks_created || doc.chunksCreated || 0,
          actualChunkCount: doc.chunks_created || doc.actualChunkCount || 0,
          vectorCount: doc.vector_count || doc.vectorCount || 0,
          vectorsInQdrant: doc.vector_count || doc.vectorsInQdrant || 0,
          progressPercentage: 0,
          isProcessing: false,
          isCompleted: (doc.processing_status || doc.processingStatus) === 'completed',
          hasFailed: (doc.processing_status || doc.processingStatus) === 'failed',
          hasVectorMismatch: (doc.processing_status || doc.processingStatus) === 'vector_mismatch',
          canBeProcessed: true
        }))

        return NextResponse.json({
          success: true,
          data: transformedDocuments
        })
      } else {
        // If n8n returns proper format, use it
        return NextResponse.json(result)
      }
    } catch (n8nError) {
      console.warn("n8n not available, returning empty documents list:", n8nError)
      // Return empty documents list instead of error when n8n is not available
      return NextResponse.json({
        success: true,
        data: [],
        message: "Document service is starting up. Please try again in a moment."
      })
    }

  } catch (error) {
    console.error("Get documents error:", error)
    return NextResponse.json(
      { error: "Failed to fetch documents" },
      { status: 500 }
    )
  }
} 
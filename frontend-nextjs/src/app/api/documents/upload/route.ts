import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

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

    const formData = await request.formData()
    const file = formData.get('data') as File
    
    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      )
    }

    // Create new FormData with user_id for n8n
    const n8nFormData = new FormData()
    n8nFormData.append('data', file)
    n8nFormData.append('user_id', session.user.id)

    // Try to forward to n8n webhook
    try {
      const n8nResponse = await fetch("http://n8n:5678/webhook/upload-document", {
        method: "POST",
        body: n8nFormData,
        signal: AbortSignal.timeout(10000) // 10 second timeout for uploads
      })

      if (!n8nResponse.ok) {
        throw new Error(`n8n request failed: ${n8nResponse.status}`)
      }

      const result = await n8nResponse.json()
      return NextResponse.json(result)
    } catch (n8nError) {
      console.warn("n8n not available for upload:", n8nError)
      return NextResponse.json({
        success: false,
        error: "Document processing service is not available. Please try again in a moment or check if n8n workflows are activated."
      }, { status: 503 })
    }

  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      { error: "Failed to upload document" },
      { status: 500 }
    )
  }
} 
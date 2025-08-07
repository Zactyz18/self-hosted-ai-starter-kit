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

    const { file_id } = await request.json()
    
    if (!file_id) {
      return NextResponse.json(
        { error: "File ID is required" },
        { status: 400 }
      )
    }

    // Forward to n8n webhook with user_id
    const n8nResponse = await fetch("http://n8n:5678/webhook/delete-document", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        file_id,
        user_id: session.user.id
      })
    })

    if (!n8nResponse.ok) {
      throw new Error(`n8n request failed: ${n8nResponse.status}`)
    }

    const result = await n8nResponse.json()
    return NextResponse.json(result)

  } catch (error) {
    console.error("Delete error:", error)
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    )
  }
} 
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    // Get user session
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { 
          success: false,
          message: "Authentication required. Please sign in to chat with your documents.",
          meta: { documentsUsed: 0, hasContext: false }
        },
        { status: 401 }
      )
    }

    const { message } = await request.json()
    
    if (!message) {
      return NextResponse.json(
        { 
          success: false,
          message: "Message is required",
          meta: { documentsUsed: 0, hasContext: false }
        },
        { status: 400 }
      )
    }

    // Try to forward to n8n webhook with user_id
    try {
      const n8nResponse = await fetch("http://n8n:5678/webhook/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          user_id: session.user.id
        }),
        signal: AbortSignal.timeout(30000) // 30 second timeout for chat
      })

      if (!n8nResponse.ok) {
        throw new Error(`n8n request failed: ${n8nResponse.status}`)
      }

      const result = await n8nResponse.json()
      return NextResponse.json(result)
    } catch (n8nError) {
      console.warn("n8n not available for chat:", n8nError)
      return NextResponse.json({
        success: false,
        message: "The AI service is not available right now. Please try again in a moment or check if n8n workflows are activated.",
        meta: { documentsUsed: 0, hasContext: false }
      })
    }

  } catch (error) {
    console.error("Chat error:", error)
    return NextResponse.json(
      { 
        success: false,
        message: "Sorry, I encountered an error while processing your message. Please try again.",
        meta: {
          documentsUsed: 0,
          hasContext: false,
        }
      },
      { status: 500 }
    )
  }
} 
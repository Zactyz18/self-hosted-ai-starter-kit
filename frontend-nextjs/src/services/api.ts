// API Service Layer for RAG Document Management
// This now communicates with Next.js API routes (BFF) instead of directly with n8n

interface Document {
  id: number;
  file_id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  filePath: string;
  uploadTime: string;
  lastUpdated: string;
  processingStatus: 'uploaded' | 'processing' | 'vectorizing' | 'completed' | 'failed' | 'vector_mismatch';
  statusDetails: string;
  chunksCreated: number;
  actualChunkCount: number;
  vectorCount: number;
  vectorsInQdrant: number;
  progressPercentage: number;
  isProcessing: boolean;
  isCompleted: boolean;
  hasFailed: boolean;
  hasVectorMismatch: boolean;
  canBeProcessed: boolean;
}

interface ChatMessage {
  success: boolean;
  message: string;
  meta: {
    documentsUsed: number;
    hasContext: boolean;
  };
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: Record<string, unknown>;
}

// Configuration - these now point to Next.js API routes
const API_ENDPOINTS = {
  uploadDocument: '/api/documents/upload',
  documentStatus: '/api/documents',
  deleteDocument: '/api/documents/delete',
  chat: '/api/chat',
};

// Upload a document (saves to local storage, returns immediately)
// Processing happens automatically via the scheduled workflow
export const uploadDocument = async (file: File): Promise<ApiResponse> => {
  try {
    const formData = new FormData();
    formData.append('data', file); // n8n expects 'data' field for $binary.data access

    const response = await fetch(API_ENDPOINTS.uploadDocument, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // Processing happens automatically via scheduled n8n workflow
    // No need to manually trigger processing
    
    return result;
  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed',
    };
  }
};

// Note: Document processing happens automatically via n8n scheduled workflow
// No manual processing endpoint needed

// Get list of uploaded documents with processing status
export const getDocuments = async (): Promise<ApiResponse<Document[]>> => {
  try {
    const response = await fetch(API_ENDPOINTS.documentStatus, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // The Next.js API route now handles the response transformation
    return result;
  } catch (error) {
    console.error('Get documents error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch documents',
      data: [],
    };
  }
};

// Delete a document by file_id
export const deleteDocument = async (file_id: string): Promise<ApiResponse> => {
  try {
    const response = await fetch(API_ENDPOINTS.deleteDocument, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ file_id }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Delete error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Delete failed',
    };
  }
};

// Send a chat message and get RAG response
export const sendMessage = async (message: string): Promise<ChatMessage> => {
  try {
    const response = await fetch(API_ENDPOINTS.chat, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // Ensure response matches expected format
    return {
      success: result.success || false,
      message: result.message || 'No response',
      meta: {
        documentsUsed: result.meta?.documentsUsed || 0,
        hasContext: result.meta?.hasContext || false,
      },
    };
  } catch (error) {
    console.error('Chat error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Chat failed',
      meta: {
        documentsUsed: 0,
        hasContext: false,
      },
    };
  }
};

// Export types for use in components
export type { Document, ChatMessage, ApiResponse }; 
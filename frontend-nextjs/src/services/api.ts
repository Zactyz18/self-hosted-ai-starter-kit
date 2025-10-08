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

// ============================================
// RFP ANALYSIS API FUNCTIONS
// ============================================

interface RfpBatch {
  id: number;
  batchName: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  totalQuestions: number;
  completedQuestions: number;
  documentCount: number;
  createdAt: string;
  startedProcessingAt?: string;
  completedAt?: string;
  errorMessage?: string;
  progressPercentage: number;
}

interface RfpBatchDetails extends RfpBatch {
  documentSnapshot: any[];
  overallSummary?: string;
  answers: RfpAnswer[];
}

interface RfpAnswer {
  id: number;
  questionId: number;
  questionText: string;
  questionOrder: number;
  category: string;
  answerText: string;
  documentsUsed: number;
  confidenceScore?: number;
  metadata?: any;
  createdAt: string;
}

// Create a new RFP analysis batch
export const createRfpAnalysis = async (batchName?: string): Promise<ApiResponse> => {
  try {
    const response = await fetch('/api/rfp-analysis/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ batchName }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error || 'Failed to create analysis',
      };
    }

    return await response.json();
  } catch (error) {
    console.error('Create RFP analysis error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create analysis',
    };
  }
};

// Get list of all RFP analysis batches for the current user
export const getRfpAnalyses = async (): Promise<ApiResponse<RfpBatch[]>> => {
  try {
    const response = await fetch('/api/rfp-analysis', {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Get RFP analyses error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch analyses',
      data: [],
    };
  }
};

// Get details of a specific RFP analysis batch
export const getRfpAnalysis = async (batchId: number): Promise<ApiResponse<RfpBatchDetails>> => {
  try {
    const response = await fetch(`/api/rfp-analysis/${batchId}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Get RFP analysis details error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch analysis details',
    };
  }
};

// Export RFP analysis to CSV or JSON
export const exportRfpAnalysis = async (batchId: number, format: 'csv' | 'json' = 'csv'): Promise<void> => {
  try {
    const response = await fetch(`/api/rfp-analysis/${batchId}/export?format=${format}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Download the file
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rfp-analysis-${batchId}-${Date.now()}.${format}`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('Export RFP analysis error:', error);
    throw error;
  }
};

// Export types for use in components
export type { Document, ChatMessage, ApiResponse, RfpBatch, RfpBatchDetails, RfpAnswer }; 
'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ChatWindow } from '@/components/ChatWindow'
import { DocumentUploader } from '@/components/DocumentUploader'
import { DocumentList } from '@/components/DocumentList'
import { getDocuments, createRfpAnalysis, getRfpAnalyses, type Document } from '@/services/api'

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [documents, setDocuments] = useState<Document[]>([])
  const [isCreatingAnalysis, setIsCreatingAnalysis] = useState(false)
  const [hasActiveAnalysis, setHasActiveAnalysis] = useState(false)
  const [showBatchNameModal, setShowBatchNameModal] = useState(false)
  const [batchName, setBatchName] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchDocuments()
      checkActiveAnalysis()
    }
  }, [status, refreshTrigger])

  const fetchDocuments = async () => {
    const result = await getDocuments()
    if (result.success && result.data) {
      setDocuments(result.data)
    }
  }

  const checkActiveAnalysis = async () => {
    const result = await getRfpAnalyses()
    if (result.success && result.data) {
      const active = result.data.some(batch => 
        batch.status === 'queued' || batch.status === 'processing'
      )
      setHasActiveAnalysis(active)
    }
  }

  const handleUploadSuccess = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  const handleDeleteSuccess = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  const handleDocumentRefresh = () => {
    // When documents are refreshed, update local state
    fetchDocuments()
    checkActiveAnalysis()
  }

  const canCreateAnalysis = () => {
    if (documents.length === 0) return false
    if (hasActiveAnalysis) return false
    return documents.every(doc => doc.processingStatus === 'completed')
  }

  const getAnalysisButtonTooltip = () => {
    if (documents.length === 0) return 'Upload documents first'
    if (hasActiveAnalysis) return 'An analysis is already in progress'
    const processingCount = documents.filter(doc => doc.processingStatus !== 'completed').length
    if (processingCount > 0) return `${processingCount} document(s) still processing`
    return 'Create a new RFP BID Analysis'
  }

  const handleCreateAnalysis = async () => {
    if (!canCreateAnalysis()) return
    
    setIsCreatingAnalysis(true)
    try {
      const result = await createRfpAnalysis(batchName || undefined)
      if (result.success) {
        setBatchName('')
        setShowBatchNameModal(false)
        setHasActiveAnalysis(true)
        router.push('/rfp-analysis')
      } else {
        alert('Failed to create analysis: ' + (result.error || 'Unknown error'))
      }
    } catch (err) {
      alert('Failed to create analysis: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setIsCreatingAnalysis(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4EACFA] mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null // Will redirect via useEffect
  }

  const handleSignOut = () => {
    signOut({ callbackUrl: '/auth/signin' })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <img src="/ISW.ico" alt="Initium Softworks" className="w-8 h-8" />
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-slate-900">RFP Document Analyzer</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-slate-500">
                Upload • Chat • Analyze
              </div>
              <div className="flex items-center space-x-2 px-3 py-2 bg-slate-50 rounded-md">
                <div className="w-8 h-8 bg-[#4EACFA] rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {(session.user?.name || session.user?.email || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="text-sm">
                  <p className="font-medium text-slate-900">{session.user?.name || 'User'}</p>
                  <p className="text-slate-500 text-xs">{session.user?.email}</p>
                </div>
            </div>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-slate-700 bg-slate-100 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#4EACFA]"
            >
              Sign out
            </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section with RFP Analysis CTA */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">
            Intelligent RFP Chat and Analysis
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-6">
            Chat with your documents using AI-powered insights.
            Upload files and get instant, context-aware responses from our RAG system.
          </p>
          
          {/* RFP Analysis Button */}
          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={() => setShowBatchNameModal(true)}
              disabled={!canCreateAnalysis() || isCreatingAnalysis}
              title={getAnalysisButtonTooltip()}
              className={`px-8 py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 ${
                canCreateAnalysis() && !isCreatingAnalysis
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 shadow-lg'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isCreatingAnalysis ? (
                <span className="flex items-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating Analysis...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Generate RFP BID Analysis</span>
                </span>
              )}
            </button>
            <button
              onClick={() => router.push('/rfp-analysis')}
              className="px-6 py-4 bg-white text-slate-700 rounded-lg font-semibold border-2 border-slate-300 hover:border-[#4EACFA] hover:text-[#4EACFA] transition-colors"
            >
              View Past Analyses
            </button>
          </div>
          
          {!canCreateAnalysis() && (
            <p className="mt-3 text-sm text-slate-500">
              {getAnalysisButtonTooltip()}
            </p>
          )}
        </div>

        {/* Chat Interface - Full Width at Top */}
        <div className="mb-12">
          <ChatWindow className="h-full" />
        </div>

        {/* Two Column Layout - Upload and Documents */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section - Left */}
          <div>
            <DocumentUploader 
              onUploadSuccess={handleUploadSuccess}
              disabled={hasActiveAnalysis}
              disabledMessage="Document uploads are disabled while an RFP analysis is processing"
            />
          </div>

          {/* Documents List - Right */}
          <div>
            <DocumentList
              refreshTrigger={refreshTrigger}
              onDeleteSuccess={handleDeleteSuccess}
              onRefresh={handleDocumentRefresh}
              disableDelete={hasActiveAnalysis}
            />
          </div>
        </div>
      </main>

      {/* Batch Name Modal */}
      {showBatchNameModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Create RFP BID Analysis</h3>
            <p className="text-slate-600 mb-4">
              This will analyze all {documents.length} document{documents.length !== 1 ? 's' : ''} and answer 25 predefined questions.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Batch Name (optional)
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g., Project ABC Analysis - Jan 2025"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4EACFA] focus:border-[#4EACFA] text-slate-900"
              />
              <p className="mt-1 text-xs text-slate-500">
                Leave blank for auto-generated name
              </p>
            </div>
            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={() => {
                  setShowBatchNameModal(false)
                  setBatchName('')
                }}
                className="px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateAnalysis}
                disabled={isCreatingAnalysis}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-slate-300 transition-colors"
              >
                {isCreatingAnalysis ? 'Creating...' : 'Create Analysis'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Logo and Description */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <img src="/ISW.ico" alt="Initium Softworks" className="w-8 h-8" />
                <h3 className="text-xl font-bold text-white">RFP Document Analyzer</h3>
              </div>
              <p className="text-slate-400 max-w-md">
                Powered by cutting-edge AI technology to help you analyze, understand, and extract insights 
                from your documents.
              </p>
            </div>

            {/* Technology */}
            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Powered By</h4>
              <div className="flex flex-wrap gap-4 text-slate-400">
                <span>OpenAI GPT-4</span>
                <span>Qdrant Vector DB</span>
                <span>n8n</span>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-slate-800 mt-6 pt-4">
            <p className="text-slate-400 text-sm text-center">
              &copy; 2025 Initium Softworks LLC. All rights reserved.
          </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

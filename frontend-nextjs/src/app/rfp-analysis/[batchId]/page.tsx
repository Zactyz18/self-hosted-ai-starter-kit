'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getRfpAnalysis, exportRfpAnalysis, type RfpBatchDetails } from '@/services/api'

export default function RfpAnalysisDetailPage({ params }: { params: { batchId: string } }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [analysis, setAnalysis] = useState<RfpBatchDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchAnalysis()
    }
  }, [status, params.batchId])

  const fetchAnalysis = async () => {
    try {
      const batchId = parseInt(params.batchId)
      if (isNaN(batchId)) {
        setError('Invalid batch ID')
        setIsLoading(false)
        return
      }

      const result = await getRfpAnalysis(batchId)
      if (result.success && result.data) {
        setAnalysis(result.data)
      } else {
        setError(result.error || 'Failed to fetch analysis')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = async (format: 'csv' | 'json') => {
    setIsExporting(true)
    try {
      const batchId = parseInt(params.batchId)
      await exportRfpAnalysis(batchId, format)
    } catch (err) {
      alert('Failed to export analysis: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setIsExporting(false)
    }
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Get unique categories
  const categories = analysis?.answers 
    ? ['all', ...Array.from(new Set(analysis.answers.map(a => a.category).filter(Boolean)))]
    : ['all']

  // Filter answers based on search and category
  const filteredAnswers = analysis?.answers.filter(answer => {
    const matchesSearch = searchTerm === '' || 
      answer.questionText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      answer.answerText.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesCategory = selectedCategory === 'all' || answer.category === selectedCategory

    return matchesSearch && matchesCategory
  }) || []

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4EACFA] mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading analysis...</p>
        </div>
      </div>
    )
  }

  if (error || !analysis) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-medium text-slate-900 mb-2">Error Loading Analysis</h3>
          <p className="text-slate-500 mb-4">{error}</p>
          <button
            onClick={() => router.push('/rfp-analysis')}
            className="px-4 py-2 bg-[#4EACFA] text-white rounded-md hover:bg-[#3A9BF0] transition-colors"
          >
            Back to List
          </button>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/rfp-analysis')}
                className="text-slate-500 hover:text-slate-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{analysis.batchName}</h1>
                <p className="text-sm text-slate-500">Created: {formatDate(analysis.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => handleExport('csv')}
                disabled={isExporting}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-slate-300 transition-colors"
              >
                {isExporting ? 'Exporting...' : 'Export CSV'}
              </button>
              <button
                onClick={() => handleExport('json')}
                disabled={isExporting}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-slate-300 transition-colors"
              >
                {isExporting ? 'Exporting...' : 'Export JSON'}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Document Snapshot Section */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Documents Used</h2>
          <div className="space-y-2">
            {analysis.documentSnapshot.map((doc: any, index: number) => (
              <div key={index} className="flex items-center space-x-3 text-sm">
                <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4 4h12v12H4V4zm2 2v8h8V6H6z"/>
                </svg>
                <span className="text-slate-700">{doc.fileName}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">{doc.chunksCreated} chunks</span>
              </div>
            ))}
          </div>
        </div>

        {/* Overall Summary Section */}
        {analysis.overallSummary && (
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-3">Overall Summary</h2>
            <p className="text-slate-700 whitespace-pre-wrap">{analysis.overallSummary}</p>
          </div>
        )}

        {/* Search and Filter */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search questions and answers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4EACFA] focus:border-[#4EACFA] text-slate-900"
              />
            </div>
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#4EACFA] focus:border-[#4EACFA] text-slate-900"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Questions and Answers */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-semibold text-slate-900">
              Questions & Answers ({filteredAnswers.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {filteredAnswers.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                No results found for your search.
              </div>
            ) : (
              filteredAnswers.map((answer) => (
                <div key={answer.id} className="p-6 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <span className="flex items-center justify-center w-8 h-8 bg-[#4EACFA] text-white rounded-full text-sm font-semibold">
                        {answer.questionOrder}
                      </span>
                      {answer.category && (
                        <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                          {answer.category}
                        </span>
                      )}
                    </div>
                    {answer.documentsUsed > 0 && (
                      <span className="text-xs text-slate-500">
                        {answer.documentsUsed} doc{answer.documentsUsed !== 1 ? 's' : ''} referenced
                      </span>
                    )}
                  </div>
                  <div className="mb-3">
                    <h3 className="text-lg font-medium text-slate-900 mb-2">
                      {answer.questionText}
                    </h3>
                  </div>
                  <div className="pl-11">
                    <p className="text-slate-700 whitespace-pre-wrap">{answer.answerText}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  )
}


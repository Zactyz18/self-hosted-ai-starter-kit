'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getRfpAnalyses, type RfpBatch } from '@/services/api'

export default function RfpAnalysisListPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [batches, setBatches] = useState<RfpBatch[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchBatches()
      // Poll for updates every 5 seconds
      const interval = setInterval(fetchBatches, 5000)
      return () => clearInterval(interval)
    }
  }, [status])

  const fetchBatches = async () => {
    try {
      const result = await getRfpAnalyses()
      if (result.success && result.data) {
        setBatches(result.data)
      } else {
        setError(result.error || 'Failed to fetch analyses')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return 'bg-blue-100 text-blue-800'
      case 'processing': return 'bg-yellow-100 text-yellow-800'
      case 'completed': return 'bg-green-100 text-green-800'
      case 'failed': return 'bg-red-100 text-red-800'
      default: return 'bg-slate-100 text-slate-800'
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

  if (status === 'loading' || isLoading) {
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
    return null
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/')}
                className="text-slate-500 hover:text-slate-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <h1 className="text-2xl font-bold text-slate-900">RFP BID Analysis Reports</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {batches.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-medium text-slate-900 mb-2">No analysis reports yet</h3>
            <p className="text-slate-500 mb-6">Create your first RFP BID Analysis from the main page.</p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 bg-[#4EACFA] text-white rounded-lg hover:bg-[#3A9BF0] transition-colors"
            >
              Go to Documents
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {batches.map((batch) => (
              <div
                key={batch.id}
                className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-slate-900">{batch.batchName}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>
                        {batch.status.charAt(0).toUpperCase() + batch.status.slice(1)}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-6 text-sm text-slate-500 mb-3">
                      <span>Created: {formatDate(batch.createdAt)}</span>
                      <span>•</span>
                      <span>{batch.documentCount} document{batch.documentCount !== 1 ? 's' : ''}</span>
                      <span>•</span>
                      <span>{batch.completedQuestions} / {batch.totalQuestions} questions</span>
                    </div>

                    {(batch.status === 'processing' || batch.status === 'queued') && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-slate-600">Progress</span>
                          <span className="text-slate-600">{batch.progressPercentage}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div
                            className="bg-[#4EACFA] h-2 rounded-full transition-all duration-300"
                            style={{ width: `${batch.progressPercentage}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {batch.completedAt && (
                      <div className="text-sm text-slate-500">
                        Completed: {formatDate(batch.completedAt)}
                      </div>
                    )}

                    {batch.errorMessage && (
                      <div className="mt-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
                        {batch.errorMessage}
                      </div>
                    )}
                  </div>

                  <div className="ml-4">
                    {batch.status === 'completed' ? (
                      <button
                        onClick={() => router.push(`/rfp-analysis/${batch.id}`)}
                        className="px-4 py-2 bg-[#4EACFA] text-white rounded-md hover:bg-[#3A9BF0] transition-colors"
                      >
                        View Report
                      </button>
                    ) : (
                      <button
                        disabled
                        className="px-4 py-2 bg-slate-200 text-slate-500 rounded-md cursor-not-allowed"
                      >
                        Processing...
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}


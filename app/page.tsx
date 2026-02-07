'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Loader2, TrendingUp, BarChart3, FileText, History, Home, Copy, Download, ArrowLeft } from 'lucide-react'
import { copyToClipboard } from '@/lib/clipboard'

// Agent IDs
const MARKET_COORDINATOR_ID = '6986eeeb1b20cb762a3de025'

// TypeScript Interfaces from actual response schemas
interface TweetMetrics {
  likes: number
  retweets: number
  replies: number
}

interface Tweet {
  id: string
  text: string
  author: string
  created_at: string
  metrics: TweetMetrics
}

interface TweetCollectorResult {
  query: string
  tweet_count: number
  tweets: Tweet[]
  date_range: string
}

interface SentimentBreakdown {
  bullish_count: number
  bearish_count: number
  neutral_count: number
  bullish_percentage: number
  bearish_percentage: number
  neutral_percentage: number
}

interface KeyInfluencer {
  username: string
  sentiment: string
  reach: number
}

interface NotableTweet {
  text: string
  author: string
  sentiment: string
  engagement: number
}

interface SentimentAnalysisResult {
  overall_sentiment: string
  sentiment_score: number
  sentiment_breakdown: SentimentBreakdown
  trending_topics: string[]
  key_influencers: KeyInfluencer[]
  market_signals: string[]
  notable_tweets: NotableTweet[]
}

interface KeyTrend {
  trend: string
  description: string
  significance: string
}

interface InfluentialVoice {
  username: string
  key_message: string
  impact: string
}

interface MarketSignal {
  signal: string
  implication: string
  action_consideration: string
}

interface SentimentOverview {
  overall_sentiment: string
  confidence_level: string
  summary: string
}

interface DataSummary {
  total_tweets_analyzed: number
  sentiment_distribution: string
  analysis_period: string
}

interface ReportGeneratorResult {
  report_title: string
  generated_at: string
  executive_summary: string
  sentiment_overview: SentimentOverview
  key_trends: KeyTrend[]
  influential_voices: InfluentialVoice[]
  market_signals: MarketSignal[]
  learning_takeaways: string[]
  data_summary: DataSummary
  recommendations: string
}

interface AnalysisData {
  id: string
  ticker: string
  sentiment: string
  createdAt: string
  tweetCount: number
  sentimentScore: number
  tweetData?: TweetCollectorResult
  sentimentData?: SentimentAnalysisResult
  reportData?: ReportGeneratorResult
}

type Screen = 'dashboard' | 'results' | 'history'

export default function Home() {
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [ticker, setTicker] = useState('')
  const [dateRange, setDateRange] = useState('7 days')
  const [loading, setLoading] = useState(false)
  const [loadingStage, setLoadingStage] = useState('')
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisData | null>(null)
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisData[]>([])
  const [totalAnalyses, setTotalAnalyses] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async () => {
    if (!ticker.trim()) {
      setError('Please enter a stock ticker or topic')
      return
    }

    setLoading(true)
    setError(null)
    setLoadingStage('Collecting tweets...')

    try {
      const message = `Analyze market sentiment for ${ticker} over the last ${dateRange}. Collect tweets, analyze sentiment, and generate a comprehensive report.`

      const result = await callAIAgent(message, MARKET_COORDINATOR_ID)

      if (!result.success) {
        setError(result.error || 'Analysis failed')
        setLoading(false)
        return
      }

      setLoadingStage('Analyzing sentiment...')

      // Parse response - coordinator may return conversational text or structured data
      const response = result.response

      // Handle conversational response (agent asks for input)
      if (response.result && typeof response.result === 'object') {
        const resultData = response.result as any

        // Check if we got sub-agent results
        if (resultData.sub_agent_results && Array.isArray(resultData.sub_agent_results)) {
          setLoadingStage('Generating report...')

          // Extract data from sub-agents
          const tweetCollectorData = resultData.sub_agent_results.find(
            (r: any) => r.agent_name?.includes('Tweet') || r.output?.tweets
          )?.output as TweetCollectorResult | undefined

          const sentimentAnalyzerData = resultData.sub_agent_results.find(
            (r: any) => r.agent_name?.includes('Sentiment') || r.output?.sentiment_breakdown
          )?.output as SentimentAnalysisResult | undefined

          const reportGeneratorData = resultData.sub_agent_results.find(
            (r: any) => r.agent_name?.includes('Report') || r.output?.report_title
          )?.output as ReportGeneratorResult | undefined

          // Create analysis object
          const analysis: AnalysisData = {
            id: Date.now().toString(),
            ticker: ticker.toUpperCase(),
            sentiment: sentimentAnalyzerData?.overall_sentiment || 'NEUTRAL',
            createdAt: new Date().toISOString(),
            tweetCount: tweetCollectorData?.tweet_count || 0,
            sentimentScore: sentimentAnalyzerData?.sentiment_score || 0,
            tweetData: tweetCollectorData,
            sentimentData: sentimentAnalyzerData,
            reportData: reportGeneratorData,
          }

          setCurrentAnalysis(analysis)
          setAnalysisHistory(prev => [analysis, ...prev])
          setTotalAnalyses(prev => prev + 1)
          setScreen('results')
        } else {
          // Coordinator returned conversational response
          setError('Analysis incomplete. The coordinator is asking for more information. Please try again with a specific stock ticker.')
        }
      } else {
        setError('Unexpected response format from coordinator')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setLoading(false)
      setLoadingStage('')
    }
  }

  const handleCopyReport = () => {
    if (!currentAnalysis?.reportData) return

    const report = currentAnalysis.reportData
    const reportText = `
${report.report_title}
Generated: ${report.generated_at}

EXECUTIVE SUMMARY
${report.executive_summary}

SENTIMENT OVERVIEW
Overall Sentiment: ${report.sentiment_overview.overall_sentiment}
Confidence Level: ${report.sentiment_overview.confidence_level}
${report.sentiment_overview.summary}

KEY TRENDS
${report.key_trends.map((t, i) => `${i + 1}. ${t.trend}\n   ${t.description}\n   Significance: ${t.significance}`).join('\n\n')}

INFLUENTIAL VOICES
${report.influential_voices.map((v, i) => `${i + 1}. @${v.username}\n   ${v.key_message}\n   Impact: ${v.impact}`).join('\n\n')}

MARKET SIGNALS
${report.market_signals.map((s, i) => `${i + 1}. ${s.signal}\n   Implication: ${s.implication}\n   Action: ${s.action_consideration}`).join('\n\n')}

LEARNING TAKEAWAYS
${report.learning_takeaways.map((t, i) => `${i + 1}. ${t}`).join('\n')}

DATA SUMMARY
Total Tweets Analyzed: ${report.data_summary.total_tweets_analyzed}
Sentiment Distribution: ${report.data_summary.sentiment_distribution}
Analysis Period: ${report.data_summary.analysis_period}

RECOMMENDATIONS
${report.recommendations}
    `.trim()

    copyToClipboard(reportText)
  }

  const handleDownloadPDF = () => {
    if (!currentAnalysis?.reportData) return

    const report = currentAnalysis.reportData
    const reportText = `
${report.report_title}
Generated: ${report.generated_at}

EXECUTIVE SUMMARY
${report.executive_summary}

SENTIMENT OVERVIEW
Overall Sentiment: ${report.sentiment_overview.overall_sentiment}
Confidence Level: ${report.sentiment_overview.confidence_level}
${report.sentiment_overview.summary}

KEY TRENDS
${report.key_trends.map((t, i) => `${i + 1}. ${t.trend}\n   ${t.description}\n   Significance: ${t.significance}`).join('\n\n')}

INFLUENTIAL VOICES
${report.influential_voices.map((v, i) => `${i + 1}. @${v.username}\n   ${v.key_message}\n   Impact: ${v.impact}`).join('\n\n')}

MARKET SIGNALS
${report.market_signals.map((s, i) => `${i + 1}. ${s.signal}\n   Implication: ${s.implication}\n   Action: ${s.action_consideration}`).join('\n\n')}

LEARNING TAKEAWAYS
${report.learning_takeaways.map((t, i) => `${i + 1}. ${t}`).join('\n')}

DATA SUMMARY
Total Tweets Analyzed: ${report.data_summary.total_tweets_analyzed}
Sentiment Distribution: ${report.data_summary.sentiment_distribution}
Analysis Period: ${report.data_summary.analysis_period}

RECOMMENDATIONS
${report.recommendations}
    `.trim()

    const blob = new Blob([reportText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${currentAnalysis.ticker}_analysis_${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const getSentimentColor = (sentiment: string) => {
    const s = sentiment.toUpperCase()
    if (s === 'BULLISH') return 'text-green-500'
    if (s === 'BEARISH') return 'text-red-500'
    return 'text-gray-500'
  }

  const getSentimentBgColor = (sentiment: string) => {
    const s = sentiment.toUpperCase()
    if (s === 'BULLISH') return 'bg-green-500/10 border-green-500/20'
    if (s === 'BEARISH') return 'bg-red-500/10 border-red-500/20'
    return 'bg-gray-500/10 border-gray-500/20'
  }

  // Dashboard Screen
  if (screen === 'dashboard') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Navigation Header */}
        <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-8 h-8 text-blue-500" />
                <h1 className="text-2xl font-bold text-white">Stock Market Analysis Hub</h1>
              </div>
              <Button
                variant="ghost"
                onClick={() => setScreen('history')}
                className="text-slate-300 hover:text-white"
              >
                <History className="w-5 h-5 mr-2" />
                History
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Search Input Card */}
          <Card className="bg-slate-800/50 border-slate-700 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-xl">Start New Analysis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-slate-300 mb-2 block">Stock Ticker or Topic</label>
                <Input
                  placeholder="e.g., $TSLA, Apple, Bitcoin"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                  className="bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500"
                  disabled={loading}
                />
              </div>
              <div>
                <label className="text-sm text-slate-300 mb-2 block">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900/50 border border-slate-600 rounded-md text-white"
                  disabled={loading}
                >
                  <option value="1 day">Last 24 hours</option>
                  <option value="7 days">Last 7 days</option>
                  <option value="30 days">Last 30 days</option>
                </select>
              </div>
              {error && (
                <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-md p-3">
                  {error}
                </div>
              )}
              <Button
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {loadingStage || 'Analyzing...'}
                  </>
                ) : (
                  <>
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Analyze Market
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 border-blue-700/30">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-300">Total Analyses</p>
                    <p className="text-3xl font-bold text-white mt-1">{totalAnalyses}</p>
                  </div>
                  <BarChart3 className="w-12 h-12 text-blue-500/50" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-green-900/30 to-green-800/20 border-green-700/30">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-green-300">Average Sentiment</p>
                    <p className="text-3xl font-bold text-white mt-1">
                      {analysisHistory.length > 0
                        ? (analysisHistory.reduce((acc, a) => acc + (a.sentimentScore || 0), 0) / analysisHistory.length).toFixed(2)
                        : '0.00'}
                    </p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-green-500/50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Analyses List */}
          {analysisHistory.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-4">Recent Analyses</h2>
              <div className="space-y-4">
                {analysisHistory.slice(0, 5).map((analysis) => (
                  <Card
                    key={analysis.id}
                    className="bg-slate-800/50 border-slate-700 hover:border-slate-600 cursor-pointer transition-colors"
                    onClick={() => {
                      setCurrentAnalysis(analysis)
                      setScreen('results')
                    }}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-white">{analysis.ticker}</h3>
                            <span className={`text-sm px-2 py-1 rounded border ${getSentimentBgColor(analysis.sentiment)}`}>
                              <span className={getSentimentColor(analysis.sentiment)}>{analysis.sentiment}</span>
                            </span>
                          </div>
                          <p className="text-sm text-slate-400">
                            {new Date(analysis.createdAt).toLocaleDateString()} • {analysis.tweetCount} tweets analyzed
                          </p>
                        </div>
                        <div className={`text-2xl font-bold ${getSentimentColor(analysis.sentiment)}`}>
                          {(analysis.sentimentScore * 100).toFixed(0)}%
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    )
  }

  // Results Screen
  if (screen === 'results' && currentAnalysis) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Navigation Header */}
        <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  onClick={() => setScreen('dashboard')}
                  className="text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Back
                </Button>
                <h1 className="text-2xl font-bold text-white">{currentAnalysis.ticker} Analysis</h1>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => setScreen('history')}
                  className="text-slate-300 hover:text-white"
                >
                  <History className="w-5 h-5 mr-2" />
                  History
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Data Visualization */}
            <div className="space-y-6">
              {/* Tweet Summary Panel */}
              {currentAnalysis.tweetData && (
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Tweet Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-slate-400">Total Tweets</p>
                        <p className="text-2xl font-bold text-white">{currentAnalysis.tweetData.tweet_count}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Date Range</p>
                        <p className="text-sm font-medium text-white">{currentAnalysis.tweetData.date_range}</p>
                      </div>
                    </div>
                    {currentAnalysis.sentimentData && (
                      <>
                        <div>
                          <p className="text-sm text-slate-400 mb-2">Top Influencers</p>
                          <div className="space-y-2">
                            {currentAnalysis.sentimentData.key_influencers.slice(0, 3).map((influencer, i) => (
                              <div key={i} className="text-sm text-slate-300">
                                @{influencer.username} ({influencer.reach.toLocaleString()} reach)
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400 mb-2">Key Hashtags</p>
                          <div className="flex flex-wrap gap-2">
                            {currentAnalysis.sentimentData.trending_topics.slice(0, 5).map((topic, i) => (
                              <span key={i} className="text-xs px-2 py-1 bg-blue-500/20 text-blue-300 rounded">
                                {topic}
                              </span>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Sentiment Gauge */}
              {currentAnalysis.sentimentData && (
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Sentiment Analysis</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="text-center">
                      <p className="text-sm text-slate-400 mb-2">Overall Sentiment</p>
                      <p className={`text-4xl font-bold ${getSentimentColor(currentAnalysis.sentimentData.overall_sentiment)}`}>
                        {currentAnalysis.sentimentData.overall_sentiment}
                      </p>
                      <p className="text-2xl text-slate-300 mt-2">
                        {(currentAnalysis.sentimentData.sentiment_score * 100).toFixed(0)}%
                      </p>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-green-400">Bullish</span>
                          <span className="text-green-400">{currentAnalysis.sentimentData.sentiment_breakdown.bullish_percentage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${currentAnalysis.sentimentData.sentiment_breakdown.bullish_percentage}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-red-400">Bearish</span>
                          <span className="text-red-400">{currentAnalysis.sentimentData.sentiment_breakdown.bearish_percentage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-2">
                          <div
                            className="bg-red-500 h-2 rounded-full"
                            style={{ width: `${currentAnalysis.sentimentData.sentiment_breakdown.bearish_percentage}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-400">Neutral</span>
                          <span className="text-gray-400">{currentAnalysis.sentimentData.sentiment_breakdown.neutral_percentage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-2">
                          <div
                            className="bg-gray-500 h-2 rounded-full"
                            style={{ width: `${currentAnalysis.sentimentData.sentiment_breakdown.neutral_percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Trend Highlights */}
              {currentAnalysis.sentimentData && (
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Market Signals</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {currentAnalysis.sentimentData.market_signals.map((signal, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2" />
                          <p className="text-sm text-slate-300">{signal}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Generated Report */}
            {currentAnalysis.reportData && (
              <div className="space-y-6">
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white">Full Report</CardTitle>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCopyReport}
                          className="border-slate-600 text-slate-300 hover:text-white"
                        >
                          <Copy className="w-4 h-4 mr-1" />
                          Copy
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleDownloadPDF}
                          className="border-slate-600 text-slate-300 hover:text-white"
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6 max-h-[800px] overflow-y-auto">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-2">{currentAnalysis.reportData.report_title}</h3>
                      <p className="text-xs text-slate-400">Generated: {new Date(currentAnalysis.reportData.generated_at).toLocaleString()}</p>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-2">Executive Summary</h4>
                      <p className="text-sm text-slate-300 leading-relaxed">{currentAnalysis.reportData.executive_summary}</p>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-2">Sentiment Overview</h4>
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <span className="text-sm text-slate-400">Overall:</span>
                          <span className={`text-sm font-medium ${getSentimentColor(currentAnalysis.reportData.sentiment_overview.overall_sentiment)}`}>
                            {currentAnalysis.reportData.sentiment_overview.overall_sentiment}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-sm text-slate-400">Confidence:</span>
                          <span className="text-sm text-slate-300">{currentAnalysis.reportData.sentiment_overview.confidence_level}</span>
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed">{currentAnalysis.reportData.sentiment_overview.summary}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-3">Key Trends</h4>
                      <div className="space-y-4">
                        {currentAnalysis.reportData.key_trends.map((trend, i) => (
                          <div key={i} className="bg-slate-900/50 border border-slate-700 rounded-lg p-4">
                            <h5 className="text-sm font-semibold text-white mb-1">{trend.trend}</h5>
                            <p className="text-xs text-slate-300 mb-2">{trend.description}</p>
                            <p className="text-xs text-slate-400 italic">Significance: {trend.significance}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-3">Influential Voices</h4>
                      <div className="space-y-3">
                        {currentAnalysis.reportData.influential_voices.map((voice, i) => (
                          <div key={i} className="bg-slate-900/50 border border-slate-700 rounded-lg p-3">
                            <p className="text-sm font-medium text-white mb-1">@{voice.username}</p>
                            <p className="text-xs text-slate-300 mb-1">{voice.key_message}</p>
                            <p className="text-xs text-slate-400 italic">{voice.impact}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-3">Market Signals</h4>
                      <div className="space-y-3">
                        {currentAnalysis.reportData.market_signals.map((signal, i) => (
                          <div key={i} className="bg-slate-900/50 border border-slate-700 rounded-lg p-3">
                            <p className="text-sm font-medium text-white mb-1">{signal.signal}</p>
                            <p className="text-xs text-slate-300 mb-1">Implication: {signal.implication}</p>
                            <p className="text-xs text-green-400">Action: {signal.action_consideration}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-2">Learning Takeaways</h4>
                      <ul className="space-y-2">
                        {currentAnalysis.reportData.learning_takeaways.map((takeaway, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5" />
                            <p className="text-sm text-slate-300">{takeaway}</p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-2">Data Summary</h4>
                      <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-4 space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-slate-400">Tweets Analyzed:</span>
                          <span className="text-sm text-white font-medium">{currentAnalysis.reportData.data_summary.total_tweets_analyzed}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-slate-400">Distribution:</span>
                          <span className="text-sm text-white font-medium">{currentAnalysis.reportData.data_summary.sentiment_distribution}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-slate-400">Period:</span>
                          <span className="text-sm text-white font-medium">{currentAnalysis.reportData.data_summary.analysis_period}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-md font-semibold text-blue-400 mb-2">Recommendations</h4>
                      <p className="text-sm text-slate-300 leading-relaxed">{currentAnalysis.reportData.recommendations}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Action Bar */}
                <div className="flex gap-4">
                  <Button
                    onClick={() => {
                      setTicker('')
                      setScreen('dashboard')
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Home className="w-4 h-4 mr-2" />
                    New Analysis
                  </Button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    )
  }

  // History Screen
  if (screen === 'history') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Navigation Header */}
        <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  onClick={() => setScreen('dashboard')}
                  className="text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Back
                </Button>
                <h1 className="text-2xl font-bold text-white">Analysis History</h1>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Filter Bar */}
          <Card className="bg-slate-800/50 border-slate-700 mb-6">
            <CardContent className="pt-6">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-sm text-slate-300 mb-2 block">Filter by Sentiment</label>
                  <select className="w-full px-3 py-2 bg-slate-900/50 border border-slate-600 rounded-md text-white">
                    <option value="">All Sentiments</option>
                    <option value="bullish">Bullish</option>
                    <option value="bearish">Bearish</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-sm text-slate-300 mb-2 block">Sort By</label>
                  <select className="w-full px-3 py-2 bg-slate-900/50 border border-slate-600 rounded-md text-white">
                    <option value="recent">Most Recent</option>
                    <option value="oldest">Oldest</option>
                    <option value="sentiment">Sentiment Score</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Analysis Cards */}
          {analysisHistory.length === 0 ? (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6 text-center py-12">
                <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No analyses yet. Start your first analysis from the dashboard.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {analysisHistory.map((analysis) => (
                <Card
                  key={analysis.id}
                  className="bg-slate-800/50 border-slate-700 hover:border-slate-600 cursor-pointer transition-colors"
                  onClick={() => {
                    setCurrentAnalysis(analysis)
                    setScreen('results')
                  }}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="text-xl font-bold text-white">{analysis.ticker}</h3>
                          <span className={`text-sm px-3 py-1 rounded border ${getSentimentBgColor(analysis.sentiment)}`}>
                            <span className={getSentimentColor(analysis.sentiment)}>{analysis.sentiment}</span>
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-4 mb-3">
                          <div>
                            <p className="text-xs text-slate-400">Date</p>
                            <p className="text-sm text-slate-300">{new Date(analysis.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400">Tweets Analyzed</p>
                            <p className="text-sm text-slate-300">{analysis.tweetCount}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400">Sentiment Score</p>
                            <p className="text-sm text-slate-300">{(analysis.sentimentScore * 100).toFixed(1)}%</p>
                          </div>
                        </div>
                        {analysis.reportData && (
                          <p className="text-sm text-slate-400 line-clamp-2">
                            {analysis.reportData.executive_summary}
                          </p>
                        )}
                      </div>
                      <Button variant="outline" className="border-slate-600 text-slate-300 hover:text-white">
                        View Report
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>
    )
  }

  return null
}

'use client';
import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import NextImage from 'next/image';
import {
  Search, Store, Users, BarChart3, CheckCircle, AlertCircle, Loader2, Star, FileText, Clock, Copy, Shield, Lightbulb, ChevronRight, TrendingUp, ExternalLink } from 'lucide-react';

const tabs = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'audit', label: 'Site Audit', icon: Shield },
  { id: 'keywords', label: 'Keyword Research', icon: Search },
  { id: 'competitors', label: 'Competitor Analysis', icon: Users },
  { id: 'content', label: 'Content Ideas', icon: Lightbulb },
];

export default function SEODashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [keyword, setKeyword] = useState('');
  const [competitor, setCompetitor] = useState('');
  const [niche, setNiche] = useState('');
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const switchTab = (id: string) => { setActiveTab(id); setResult(null); };

  const showError = async (res: Response, fallback: string) => {
    const err = await res.json().catch(() => null);
    showToast((err && typeof err.error === 'string' && err.error) || fallback, 'error');
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/seo/overview');
      if (res.ok) setResult(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (activeTab === 'overview') fetchOverview(); }, [activeTab, fetchOverview]);

  const runAudit = async () => {
    if (!websiteUrl.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/seo/site-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: websiteUrl }),
      });
      if (res.ok) setResult(await res.json());
      else await showError(res, 'Audit failed');
    } catch (e) { console.error(e); showToast('Audit failed', 'error'); }
    finally { setLoading(false); }
  };

  const researchKeywords = async () => {
    if (!keyword.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/seo/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword, niche }),
      });
      if (res.ok) setResult(await res.json());
      else await showError(res, 'Keyword research failed');
    } catch (e) { console.error(e); showToast('Keyword research failed', 'error'); }
    finally { setLoading(false); }
  };

  const analyzeCompetitor = async () => {
    if (!competitor.trim() || !websiteUrl.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/seo/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ competitorUrl: competitor, yourUrl: websiteUrl }),
      });
      if (res.ok) setResult(await res.json());
      else await showError(res, 'Competitor analysis failed');
    } catch (e) { console.error(e); showToast('Competitor analysis failed', 'error'); }
    finally { setLoading(false); }
  };

  const generateContentIdeas = async () => {
    if (!niche.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/seo/content-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche, keyword }),
      });
      if (res.ok) setResult(await res.json());
      else await showError(res, 'Content ideas failed');
    } catch (e) { console.error(e); showToast('Content ideas failed', 'error'); }
    finally { setLoading(false); }
  };

  const copyText = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta);
      }
      showToast('Copied to clipboard');
    } catch { showToast('Copy failed', 'error'); }
  };

  const auditChecks = Array.isArray(result?.checks)
    ? (result?.checks as Array<{ name: string; status: string; message: string; fix?: string }>)
    : null;
  const auditScore = typeof result?.score === 'number' ? result.score : null;
  const auditAI = (result?.aiSummary ?? null) as { summary?: string; priorities?: Array<{ title: string; why: string; how: string }> } | null;
  const failedChecks = auditChecks ? auditChecks.filter(c => c.status !== 'ok') : [];
  const passedChecks = auditChecks ? auditChecks.filter(c => c.status === 'ok') : [];

  const copyAuditReport = () => {
    if (!auditChecks) return;
    const lines = [
      `SEO Audit — ${String(result?.url ?? websiteUrl)}`,
      `Score: ${auditScore ?? '—'}/100`,
      '',
      ...failedChecks.map(c => `[${c.status === 'error' ? 'Fix' : 'Improve'}] ${c.name}: ${c.message}${c.fix ? ` — ${c.fix}` : ''}`),
      '',
      `Passed (${passedChecks.length}): ${passedChecks.map(c => c.name).join(', ')}`,
    ];
    copyText(lines.join('\n'));
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 pt-4 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-4 sm:mb-6">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-purple-100 bg-gradient-to-br from-violet-600 via-purple-600 to-purple-700 sm:from-white sm:via-white sm:to-purple-50 p-5 sm:p-6 shadow-sm">
            <div className="relative flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 ring-1 ring-violet-200 flex items-center justify-center shrink-0 shadow-sm">
                  <NextImage src="/ainos-alpha.png" alt="AINOS" width={28} height={28} className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-2xl md:text-[26px] font-bold leading-tight text-white sm:text-gray-900">SEO &amp; Content Marketing Platform</h1>
                  <p className="text-xs sm:text-sm mt-1 text-purple-100 sm:text-gray-500">Site audits, keyword research, competitor analysis &amp; AI content ideas.</p>
                </div>
              </div>
              {/* Right-side growth motif */}
              <div className="hidden md:flex items-center gap-3 shrink-0">
                <div className="flex items-end gap-1.5 h-12">
                  <span className="w-2.5 rounded-full bg-violet-200" style={{ height: '42%' }} />
                  <span className="w-2.5 rounded-full bg-violet-300" style={{ height: '60%' }} />
                  <span className="w-2.5 rounded-full bg-violet-400" style={{ height: '80%' }} />
                  <span className="w-2.5 rounded-full bg-violet-600" style={{ height: '100%' }} />
                </div>
                <span className="grid place-items-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                  <TrendingUp className="w-5 h-5" />
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-1 mb-6 sm:overflow-x-auto sm:pb-2 lg:ml-4 scrollbar-hide">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button key={tab.id} onClick={() => switchTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl sm:rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[#5b21b6] text-white shadow-md'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-purple-300'
                }`}>
                <Icon className="w-4 h-4" />
                <span className="flex-1 sm:flex-none text-left">{tab.label}</span>
                <ChevronRight className="w-4 h-4 sm:hidden opacity-60" />
              </button>
            );
          })}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                {/* Stat cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { l: 'Connected Websites', sub: 'Add your website to get started', v: result?.websites ?? 0, i: Store, ring: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
                    { l: 'Blog Posts', sub: 'Create and manage your blog content', v: result?.posts ?? 0, i: FileText, ring: 'bg-blue-50 text-blue-600 ring-blue-100' },
                    { l: 'Scheduled Posts', sub: 'Plan your social media content', v: result?.schedules ?? 0, i: Clock, ring: 'bg-violet-50 text-violet-600 ring-violet-100' },
                  ].map((s, i) => {
                    const Icon = s.i;
                    return (
                      <div key={i} className="flex items-center gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm">
                        <div className={`w-11 h-11 rounded-full ring-1 ${s.ring} flex items-center justify-center shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 truncate">{s.l}</p>
                          <p className="text-2xl font-bold text-gray-900 leading-tight">{String(s.v)}</p>
                          <p className="text-xs text-gray-500 truncate">{s.sub}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
                      </div>
                    );
                  })}
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-100 to-purple-100 ring-1 ring-violet-200 flex items-center justify-center shrink-0">
                      <NextImage src="/ainos-alpha.png" alt="AINOS" width={18} height={18} className="w-[18px] h-[18px]" />
                    </span>
                    <h3 className="text-lg font-bold text-gray-900">Quick Actions</h3>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">New here? Start with a Site Audit. Pick any tool below.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { label: 'Run Site Audit', desc: 'Analyze on-page SEO issues', icon: Shield, ring: 'bg-violet-50 text-violet-600 ring-violet-100', action: () => setActiveTab('audit') },
                      { label: 'Research Keywords', desc: 'Find high-value keywords', icon: Search, ring: 'bg-indigo-50 text-indigo-600 ring-indigo-100', action: () => setActiveTab('keywords') },
                      { label: 'Analyze Competitor', desc: 'Compare with competitors', icon: Users, ring: 'bg-purple-50 text-purple-600 ring-purple-100', action: () => setActiveTab('competitors') },
                      { label: 'Get Content Ideas', desc: 'AI-generated blog topics', icon: Lightbulb, ring: 'bg-fuchsia-50 text-fuchsia-600 ring-fuchsia-100', action: () => setActiveTab('content') },
                    ].map((a, i) => {
                      const Icon = a.icon;
                      return (
                        <button key={i} onClick={a.action}
                          className="group flex items-center gap-3 text-left p-4 rounded-2xl bg-gray-50 hover:bg-purple-50 border border-gray-100 hover:border-purple-200 transition-all">
                          <div className={`w-10 h-10 rounded-full ring-1 ${a.ring} flex items-center justify-center shrink-0`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-gray-900 truncate">{a.label}</p>
                            <p className="text-xs text-gray-500 truncate">{a.desc}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-purple-500 shrink-0 transition-colors" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* SITE AUDIT */}
            {activeTab === 'audit' && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">Site Audit</h3>
                        <p className="text-xs text-gray-500 mt-0.5">We open your live website and check 15 things Google looks at. Takes about 10 seconds.</p>
                      </div>
                      {auditChecks && (
                        <button onClick={copyAuditReport} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors">
                          <Copy className="w-3.5 h-3.5" /> Copy report
                        </button>
                      )}
                    </div>
                <div className="flex flex-col sm:flex-row gap-2 mb-6">
                  <input value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} placeholder="https://yourwebsite.com"
                    className="w-full min-w-0 px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                  <button onClick={runAudit} disabled={loading || !websiteUrl.trim()}
                    className="w-full sm:w-auto shrink-0 justify-center px-5 py-3 rounded-xl text-white text-sm font-semibold bg-[#5b21b6] hover:bg-[#4c1d95] shadow-lg shadow-[#4c1d95]/25 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b21b6]/50 transition-colors flex items-center gap-2">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Run Audit
                  </button>
                </div>
                {auditChecks && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 flex flex-col items-center justify-center">
                        <p className={`text-5xl font-extrabold ${auditScore !== null && auditScore >= 80 ? 'text-emerald-600' : auditScore !== null && auditScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{auditScore ?? '—'}</p>
                        <p className="text-xs font-semibold text-gray-600 mt-1 uppercase tracking-wider">SEO Health Score</p>
                        <p className="text-[11px] text-gray-500 mt-1">{String(result?.techStack ?? '')} • {String(result?.wordCount ?? 0)} words</p>
                      </div>
                      <div className="lg:col-span-2 p-5 rounded-2xl bg-purple-50 border border-purple-200">
                        <h4 className="text-sm font-bold text-purple-900 flex items-center gap-2 mb-2">
                          <Star className="w-4 h-4" /> AINOS AI — What to fix first
                        </h4>
                        {auditAI ? (
                          <>
                            <p className="text-xs text-gray-700 mb-3">{auditAI.summary}</p>
                            <div className="space-y-2">
                              {(auditAI.priorities ?? []).map((p, i) => (
                                <div key={i} className="p-3 rounded-xl bg-white border border-purple-100">
                                  <p className="text-xs font-bold text-gray-900">{i + 1}. {p.title}</p>
                                  <p className="text-[11px] text-gray-500">Why: {p.why}</p>
                                  <p className="text-[11px] text-purple-700">How: {p.how}</p>
                                </div>
                              ))}
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-gray-500">AINOS AI summary unavailable right now — see the checks below.</p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-3">
                      {failedChecks.length > 0 && (
                        <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Fix these first ({failedChecks.length})</p>
                      )}
                      {failedChecks.map((check, i) => (
                        <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100">
                          <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${check.status === 'error' ? 'text-red-500' : 'text-amber-500'}`} />
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{check.name}</p>
                            <p className="text-xs text-gray-500">{check.message}</p>
                            {check.fix && (
                              <p className="text-xs text-purple-700 mt-1"><span className="font-semibold">Fix:</span> {check.fix}</p>
                            )}
                          </div>
                        </div>
                      ))}
                      {failedChecks.length === 0 && (
                        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium">
                          All 15 checks passed — your on-page SEO looks healthy.
                        </div>
                      )}
                      {passedChecks.length > 0 && (
                        <details className="rounded-xl bg-white border border-gray-100">
                          <summary className="px-4 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-between text-xs font-semibold text-gray-600">
                            <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-500" /> Passed ({passedChecks.length})</span>
                            <span className="text-gray-400">Show</span>
                          </summary>
                          <div className="px-4 pb-3 space-y-2">
                            {passedChecks.map((check, i) => (
                              <div key={i} className="flex items-start gap-2.5">
                                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-xs font-semibold text-gray-800">{check.name}</p>
                                  <p className="text-[11px] text-gray-500">{check.message}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  </div>
                )}
                {!auditChecks && !loading && (
                  <p className="text-sm text-gray-500 text-center py-8">Enter your website URL above and press Run Audit.</p>
                )}
              </div>
            )}

            {/* KEYWORDS */}
            {activeTab === 'keywords' && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
                <h3 className="text-lg font-bold text-gray-900">Keyword Research</h3>
                <p className="text-xs text-gray-500 mt-0.5 mb-4">Type a seed keyword. We pull live suggestions from Google and add AI keyword ideas around them.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                  <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Enter seed keyword e.g. digital marketing"
                    className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                  <input value={niche} onChange={e => setNiche(e.target.value)} placeholder="Your niche e.g. SaaS, Fashion, Healthcare"
                    className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                </div>
                <button onClick={researchKeywords} disabled={loading || !keyword.trim()}
                  className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold bg-[#5b21b6] hover:bg-[#4c1d95] shadow-lg shadow-[#4c1d95]/25 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b21b6]/50 transition-colors flex items-center justify-center gap-2 mb-6">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
                  Find keywords
                </button>
                {Array.isArray(result?.keywords) && (
                  <>
                    {typeof result?.dataNote === 'string' && (
                      <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-100 text-[11px] text-blue-800 leading-relaxed">
                        {result.dataNote as string}
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(result.keywords as Array<{ keyword: string; difficulty: string; volume: string; intent: string; cpc?: string; trend?: string; source?: string }>).map((k, i) => (
                        <div key={i} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <p className="text-sm font-semibold text-gray-900 min-w-0 break-words">{k.keyword}</p>
                            <button onClick={() => copyText(k.keyword)} aria-label={`Copy ${k.keyword}`} className="p-1 rounded-md hover:bg-white transition-colors shrink-0">
                              <Copy className="w-3.5 h-3.5 text-gray-400" />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            {k.source === 'google-live' ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-700">Live Google suggestion</span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-gray-200 text-gray-600">AI idea · rough estimate</span>
                            )}
                            {k.difficulty && k.difficulty !== '—' && (
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                k.difficulty === 'Low' ? 'bg-emerald-100 text-emerald-700' : k.difficulty === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                              }`}>{k.difficulty}</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                            {k.volume && k.volume !== '—' && <span>Demand: {k.volume}</span>}
                            <span>Intent: {k.intent}</span>
                            {k.cpc && k.cpc !== '—' && <span>CPC: {k.cpc}</span>}
                            {k.trend && k.trend !== 'live' && (
                              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                                k.trend === 'trending' ? 'bg-emerald-100 text-emerald-700' : k.trend === 'seasonal' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                              }`}>{k.trend}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* COMPETITORS */}
            {activeTab === 'competitors' && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
                <h3 className="text-lg font-bold text-gray-900">Competitor Analysis</h3>
                <p className="text-xs text-gray-500 mt-0.5 mb-4">We read both websites live and compare what they do better and where you can win.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                  <input value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} placeholder="Your website URL"
                    className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                  <input value={competitor} onChange={e => setCompetitor(e.target.value)} placeholder="Competitor website URL"
                    className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                </div>
                <button onClick={analyzeCompetitor} disabled={loading || !competitor.trim() || !websiteUrl.trim()}
                  className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold bg-[#5b21b6] hover:bg-[#4c1d95] shadow-lg shadow-[#4c1d95]/25 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b21b6]/50 transition-colors flex items-center justify-center gap-2 mb-6">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
                  Analyze Competitor
                </button>
                {typeof result?.analysis === 'string' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gray-50">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{result.analysis as string}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {([
                        { title: 'Competitor Strengths', items: result?.strengths, color: 'text-red-600' },
                        { title: 'Their Weaknesses', items: result?.weaknesses, color: 'text-emerald-600' },
                        { title: 'Your Opportunities', items: result?.opportunities, color: 'text-blue-600' },
                        { title: 'Keywords They Likely Rank For', items: result?.keywordsTheyRankFor, color: 'text-violet-600' },
                        { title: 'Content Gaps to Exploit', items: result?.contentGaps, color: 'text-amber-600' },
                        { title: 'Your Action Plan', items: result?.actionPlan, color: 'text-purple-600' },
                      ] as Array<{ title: string; items: unknown; color: string }>)
                        .filter(s => Array.isArray(s.items) && (s.items as unknown[]).length > 0)
                        .map((s, i) => (
                          <div key={i} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                            <p className={`text-xs font-bold uppercase tracking-wider mb-2 ${s.color}`}>{s.title}</p>
                            <ul className="space-y-1">
                              {(s.items as string[]).map((item, j) => <li key={j} className="text-xs text-gray-600">• {item}</li>)}
                            </ul>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CONTENT IDEAS */}
            {activeTab === 'content' && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
                <h3 className="text-lg font-bold text-gray-900">AI Content Ideas</h3>
                <p className="text-xs text-gray-500 mt-0.5 mb-4">Get blog titles and outlines you can write next. Press “Write this blog” to send one to the Blog Agent.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                  <input value={niche} onChange={e => setNiche(e.target.value)} placeholder="Your niche"
                    className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                  <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Target keyword (optional)"
                    className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/40 focus:border-[#5b21b6] transition-colors" />
                </div>
                <button onClick={generateContentIdeas} disabled={loading || !niche.trim()}
                  className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold bg-[#5b21b6] hover:bg-[#4c1d95] shadow-lg shadow-[#4c1d95]/25 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b21b6]/50 transition-colors flex items-center justify-center gap-2 mb-6">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
                  Generate Content Ideas
                </button>
                {Array.isArray(result?.ideas) && (
                  <div className="grid grid-cols-1 gap-3">
                    {(result.ideas as Array<{ title: string; type: string; keywords?: string[]; outline?: string[]; searchIntent?: string; estimatedReadTime?: string }>).map((idea, i) => (
                      <div key={i} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-semibold text-gray-900 min-w-0 break-words">{idea.title}</p>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">{idea.type}</span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">{(idea.keywords ?? []).join(', ')}</p>
                        <div className="flex items-center gap-2 mb-2">
                          {idea.searchIntent && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{idea.searchIntent}</span>}
                          {idea.estimatedReadTime && <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 flex items-center gap-1"><Clock className="w-3 h-3" />{idea.estimatedReadTime}</span>}
                        </div>
                        <ul className="text-xs text-gray-600 space-y-0.5">
                          {(idea.outline ?? []).map((o, j) => <li key={j}>• {o}</li>)}
                        </ul>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <button onClick={() => copyText(`${idea.title}\n\nTarget keywords: ${(idea.keywords ?? []).join(', ')}\n\nOutline:\n${(idea.outline ?? []).map(o => `- ${o}`).join('\n')}`)}
                            className="flex items-center gap-1 text-[11px] font-medium text-purple-600 hover:text-purple-700">
                            <Copy className="w-3 h-3" /> Copy idea brief
                          </button>
                          <a href={`/marketing/blog?topic=${encodeURIComponent(idea.title)}${(idea.keywords ?? []).length ? `&keywords=${encodeURIComponent((idea.keywords ?? []).join(', '))}` : ''}`}
                            className="flex items-center gap-1 text-[11px] font-semibold text-white bg-[#5b21b6] hover:bg-[#4c1d95] px-2.5 py-1 rounded-lg transition-colors">
                            <ExternalLink className="w-3 h-3" /> Write this blog
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 50, x: '-50%' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-1/2 z-[100] flex items-center gap-2 px-5 py-3 rounded-xl shadow-2xl"
            style={{ background: toast.type === 'success' ? 'hsl(142 76% 36%)' : 'hsl(0 72% 51%)', color: 'white' }}>
            {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

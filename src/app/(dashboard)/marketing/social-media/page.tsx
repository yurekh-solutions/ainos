'use client';
import { useCallback, useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import NextImage from 'next/image';
import { notifyCreditsChanged } from '@/lib/credit-events';
import {
  Upload, Star, Copy, Check, CheckCircle2, AlertCircle, Share2, MessageCircle, Instagram, Youtube, Linkedin, Twitter, Facebook, Video, Hash, Workflow, TrendingUp, Loader2, X, RefreshCw, Image as ImageIcon, Camera, Film, Globe, Eye, CalendarClock, Trash2, Bookmark, Clock } from 'lucide-react';

// Resize an image File down to max 768px on the long edge and re-encode as JPEG
// at quality 0.7. Without this, big phone photos (3-8 MB) blow past Groq's
// per-request token budget and return HTTP 413.
async function compressImage(file: File, maxEdge = 768, quality = 0.7): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Image decode failed'));
    i.src = dataUrl;
  });
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

interface PlatformCaption {
  platform: string;
  caption: string;
  hooks: string[];
  hashtags: string[];
  characterCount: number;
  // Platform publishing ceiling, and whether the delivered caption had to be
  // shortened to fit it.
  limit?: number;
  trimmed?: boolean;
}

interface GeneratedContent {
  topic: string;
  imageAnalysis?: string;
  visionFailed?: boolean;
  platforms: PlatformCaption[];
  generalTips: string[];
}

interface SavedPost {
  id: string;
  topic: string;
  tone?: string | null;
  language: string;
  platforms: PlatformCaption[];
  generalTips?: string[] | null;
  imageAnalysis?: string | null;
  status: 'saved' | 'scheduled' | 'posted' | string;
  scheduledAt?: string | null;
  postedAt?: string | null;
  createdAt: string;
}

// Local datetime value for a "datetime-local" input, rounded to the next hour
function defaultScheduleValue(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatWhen(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const platformConfig: Record<string, { icon: typeof Instagram; color: string; bgColor: string; maxChars: number; label: string }> = {
  instagram: { icon: Instagram, color: 'text-pink-600', bgColor: 'bg-pink-50 border-pink-200', maxChars: 2200, label: 'Instagram' },
  tiktok: { icon: Video, color: 'text-gray-900', bgColor: 'bg-gray-100 border-gray-300', maxChars: 300, label: 'TikTok' },
  youtube: { icon: Youtube, color: 'text-red-600', bgColor: 'bg-red-50 border-red-200', maxChars: 5000, label: 'YouTube Shorts' },
  linkedin: { icon: Linkedin, color: 'text-blue-700', bgColor: 'bg-blue-50 border-blue-200', maxChars: 3000, label: 'LinkedIn' },
  twitter: { icon: Twitter, color: 'text-sky-500', bgColor: 'bg-sky-50 border-sky-200', maxChars: 280, label: 'X (Twitter)' },
  facebook: { icon: Facebook, color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-200', maxChars: 63206, label: 'Facebook' },
};

export default function SocialMediaPage() {
  const [topic, setTopic] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [tone, setTone] = useState('engaging');
  const [language, setLanguage] = useState('english');
  const [selectedHooks, setSelectedHooks] = useState<Record<string, number>>({});
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<GeneratedContent | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['instagram', 'tiktok', 'youtube', 'linkedin', 'twitter', 'facebook']);
  const [uploadedMedia, setUploadedMedia] = useState<{ file: File; preview: string; type: 'image' | 'video'; frame?: string; frames?: string[] } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [scanInfo, setScanInfo] = useState<{ niche?: string; mood?: string; detectedObjects?: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [savedPosts, setSavedPosts] = useState<SavedPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [savingPost, setSavingPost] = useState(false);

  // Captions are billed per caption, not per pack: 2 credits each, or 4 when the
  // caption is written from an attached image/video. Mirrors the server pricing.
  const mediaAttached = !!uploadedMedia && (uploadedMedia.type === 'image' || (uploadedMedia.frames?.length ?? 0) > 0 || !!uploadedMedia.frame);
  const creditsPerCaption = mediaAttached ? 4 : 2;
  const creditsForRun = selectedPlatforms.length * creditsPerCaption;

  useEffect(() => {
    setScheduleDate(defaultScheduleValue());
    (async () => {
      try {
        const res = await fetch('/api/social-caption/posts');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.posts)) setSavedPosts(data.posts);
        }
      } catch { /* keep empty */ }
      finally { setPostsLoading(false); }
    })();
  }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform) ? prev.filter(p => p !== platform) : [...prev, platform]
    );
  };

  // Grab a representative frame from a video as a base64 JPEG so AI vision can read reels
  // Extract multiple frames from video for better AI analysis
  const extractVideoFrames = (url: string, frameCount: number = 3): Promise<string[]> =>
    new Promise((resolve) => {
      const video = document.createElement('video');
      video.src = url;
      video.muted = true;
      video.crossOrigin = 'anonymous';
      video.playsInline = true;

      const frames: string[] = [];
      let frameIndex = 0;

      const cleanup = () => {
        video.onloadeddata = null;
        video.onseeked = null;
        video.onerror = null;
      };

      const capture = () => {
        try {
          const canvas = document.createElement('canvas');
          const maxWidth = 720;
          const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx || !canvas.width || !canvas.height) {
            frameIndex++;
            seekToNextFrame();
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          frames.push(canvas.toDataURL('image/jpeg', 0.8));
          frameIndex++;
          seekToNextFrame();
        } catch {
          frameIndex++;
          seekToNextFrame();
        }
      };

      const seekToNextFrame = () => {
        if (frameIndex >= frameCount) {
          cleanup();
          resolve(frames);
          return;
        }
        const duration = video.duration && isFinite(video.duration) ? video.duration : 0;
        if (duration === 0) {
          cleanup();
          resolve(frames);
          return;
        }
        // Extract frames from different timestamps: 10%, 50%, 90% of video
        const timestamps = [0.1, 0.5, 0.9];
        const target = duration * timestamps[frameIndex];
        video.currentTime = Math.max(0.5, Math.min(target, duration - 0.1));
      };

      video.onloadeddata = () => seekToNextFrame();
      video.onseeked = capture;
      video.onerror = () => { cleanup(); resolve(frames); };

      setTimeout(() => { cleanup(); resolve(frames); }, 10000);
    });

  // Scan the media with AI and auto-fill topic + description (async job + poll)
  const pollScanJob = async (jobId: string): Promise<{ topic?: string; description?: string; niche?: string; mood?: string; detectedObjects?: string[] }> => {
    const deadline = Date.now() + 2 * 60 * 1000; // vision scan budget + buffer
    await new Promise(r => setTimeout(r, 2000));
    while (Date.now() < deadline) {
      let resp: Response | null = null;
      try { resp = await fetch(`/api/jobs/${jobId}`); } catch { resp = null; }
      if (resp && resp.ok) {
        const { job } = await resp.json();
        if (job?.status === 'completed') return job.result as { topic?: string; description?: string; niche?: string; mood?: string; detectedObjects?: string[] };
        if (job?.status === 'failed') throw new Error(job.error || 'scan failed');
      }
      await new Promise(r => setTimeout(r, 2000));
    }
    throw new Error('Scan is taking longer than usual');
  };

  const autoFillFromMedia = async (base64: string, type: 'image' | 'video') => {
    setAnalyzing(true);
    setScanInfo(null);
    try {
      const res = await fetch('/api/social-caption/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mediaType: type, idempotencyKey: globalThis.crypto?.randomUUID?.() ?? String(Date.now()) }),
      });
      if (!res.ok) {
        const msg = res.status === 503
          ? 'AI scan is unavailable right now — fill the fields manually'
          : 'Could not scan media — fill the fields manually';
        showToast(msg, 'error');
        return;
      }
      const started = await res.json();
      const data = started?.pending && started.jobId
        ? await pollScanJob(started.jobId)
        : started;
      if (data.topic) setTopic(data.topic);
      if (data.description) setVideoDescription(data.description);
      setScanInfo({ niche: data.niche, mood: data.mood, detectedObjects: data.detectedObjects });
      if (data.topic || data.description) showToast('AI scanned your media and filled the details!');
    } catch (e) {
      console.error(e);
      showToast('Could not scan media — fill the fields manually', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileSelect = async (file: File) => {
    if (file.type.startsWith('image/')) {
      try {
        // Compress large phone photos so Groq's vision model accepts them (≤1024px, JPEG 80%).
        const base64 = await compressImage(file);
        setUploadedMedia({ file, preview: base64, type: 'image' });
      } catch {
        // Fall back to raw file if canvas compression is unavailable (e.g. exotic format)
        const reader = new FileReader();
        reader.onload = (e) => {
          setUploadedMedia({ file, preview: e.target?.result as string, type: 'image' });
        };
        reader.readAsDataURL(file);
        return;
      }
      // No auto AI scan — user fills topic/description manually.
      // Optional "Re-scan with AI" button available on the preview.
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      setUploadedMedia({ file, preview: url, type: 'video' });
      const frames = await extractVideoFrames(url, 3);
      if (frames.length > 0) {
        setUploadedMedia({ file, preview: url, type: 'video', frames });
      }
      // No auto AI scan — user fills topic/description manually.
    } else {
      showToast('Please upload an image or video file', 'error');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const removeMedia = () => {
    if (uploadedMedia?.type === 'video') URL.revokeObjectURL(uploadedMedia.preview);
    setUploadedMedia(null);
    setScanInfo(null);
  };

  const rescanMedia = () => {
    const base64 = uploadedMedia?.type === 'image' ? uploadedMedia.preview : uploadedMedia?.frame;
    if (base64 && uploadedMedia) autoFillFromMedia(base64, uploadedMedia.type);
  };

  const handleGenerate = async () => {
    if (!topic.trim() && !videoDescription.trim() && !uploadedMedia) {
      showToast('Please enter a topic, describe your content, or upload media', 'error');
      return;
    }
    setGenerating(true);
    setGenerated(null);
    try {
      const body: Record<string, unknown> = {
        topic: topic.trim(),
        videoDescription: videoDescription.trim(),
        tone,
        language,
        platforms: selectedPlatforms,
      };

      // Send image (or extracted video frames) as base64 if uploaded
      if (uploadedMedia?.type === 'image') {
        body.imageBase64 = uploadedMedia.preview;
      } else if (uploadedMedia?.type === 'video' && uploadedMedia.frames && uploadedMedia.frames.length > 0) {
        body.imageBase64 = uploadedMedia.frames; // Send multiple frames for video
      } else if (uploadedMedia?.type === 'video' && uploadedMedia.frame) {
        body.imageBase64 = uploadedMedia.frame; // Fallback to single frame
      }

      const res = await fetch('/api/social-caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        if (!Array.isArray(data.platforms) || data.platforms.length === 0) {
          showToast('AI returned no captions — please regenerate', 'error');
        } else {
          setSelectedHooks({});
          setCurrentPlanId(null);
          setGenerated(data);
          // Drop the top-bar credit pill the moment the wallet is charged.
          if (typeof data.creditsUsed === 'number' && data.creditsUsed > 0) {
            notifyCreditsChanged({
              spent: data.creditsUsed,
              balance: typeof data.creditsBalance === 'number' ? data.creditsBalance : undefined,
            });
          }
          showToast(
            data.creditsUsed > 0
              ? `Captions generated — ${data.platforms.length} × ${data.creditsPerCaption ?? creditsPerCaption} = ${data.creditsUsed} credits`
              : 'Captions generated!',
          );
        }
      } else {
        const err = await res.json().catch(() => ({ error: 'Failed' }));
        showToast(
          res.status === 402 && err.creditsRequired
            ? `Not enough credits — ${err.creditsPerCaption ?? creditsPerCaption} per caption × ${selectedPlatforms.length} = ${err.creditsRequired} needed, you have ${err.balance ?? 0}`
            : (err.error || 'Failed to generate captions'),
          'error',
        );
      }
    } catch (e) {
      console.error(e);
      showToast('Failed to generate captions — please try again', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const copyText = async (content: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      // Fallback for non-secure contexts / older browsers
      try {
        const ta = document.createElement('textarea');
        ta.value = content;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch {
        return false;
      }
    }
  };

  const handleCopy = async (platform: string, content: string) => {
    const ok = await copyText(content);
    if (!ok) { showToast('Copy failed — please select and copy manually', 'error'); return; }
    setCopiedPlatform(platform);
    showToast('Copied to clipboard!');
    setTimeout(() => setCopiedPlatform(null), 2000);
  };

  // Open a link in a new tab; if the browser blocks the popup, navigate in the
  // same tab instead so the share action never fails silently.
  const openExternal = (url: string) => {
    const win = window.open(url, '_blank');
    if (win) {
      win.opener = null;
    } else {
      window.location.assign(url);
    }
  };

  // Push a caption out to its platform with zero setup:
  // - Mobile: opens the phone's share sheet so the user posts from their own
  //   logged-in apps (Instagram, WhatsApp, TikTok, …).
  // - Desktop: X and WhatsApp accept a prefilled compose link; for the rest we
  //   copy the caption and open the platform so the user just pastes.
  const shareCaption = async (platform: string, content: string) => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: content });
        return;
      } catch (err) {
        // AbortError = user closed the sheet on purpose — no fallback needed
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    if (platform === 'twitter') {
      openExternal(`https://twitter.com/intent/tweet?text=${encodeURIComponent(content)}`);
      return;
    }
    if (platform === 'whatsapp') {
      openExternal(`https://wa.me/?text=${encodeURIComponent(content)}`);
      return;
    }

    const targets: Record<string, { name: string; url: string } | undefined> = {
      instagram: { name: 'Instagram', url: 'https://www.instagram.com/' },
      facebook: { name: 'Facebook', url: 'https://www.facebook.com/' },
      linkedin: { name: 'LinkedIn', url: 'https://www.linkedin.com/feed/?shareActive=true' },
      youtube: { name: 'YouTube Studio', url: 'https://studio.youtube.com/' },
      tiktok: { name: 'TikTok', url: 'https://www.tiktok.com/upload' },
    };
    const target = targets[platform];

    const ok = await copyText(content);
    if (!ok) { showToast('Copy failed — please select and copy manually', 'error'); return; }
    showToast(target ? `Caption copied — paste it in ${target.name}` : 'Caption copied!');
    if (target) openExternal(target.url);
  };

  const getFullCaption = (p: PlatformCaption) => {
    const hookIdx = selectedHooks[p.platform] ?? 0;
    const hook = p.hooks?.[hookIdx] ? `${p.hooks[hookIdx]}\n\n` : '';
    const hashtags = (p.hashtags?.length ?? 0) > 0 ? `\n\n${p.hashtags.join(' ')}` : '';
    return `${hook}${p.caption ?? ''}${hashtags}`;
  };

  const getFullLength = (p: PlatformCaption) => getFullCaption(p).length;

  // Keep the saved list in sync after any create / update
  const applyPostUpdate = (post: SavedPost) => {
    setSavedPosts(prev => {
      const idx = prev.findIndex(p => p.id === post.id);
      if (idx === -1) return [post, ...prev];
      const next = [...prev];
      next[idx] = post;
      return next;
    });
  };

  const saveCurrentPost = async (status: 'saved' | 'scheduled') => {
    if (!generated) return;
    if (status === 'scheduled' && !scheduleDate) {
      showToast('Pick a date and time to schedule this post', 'error');
      return;
    }
    setSavingPost(true);
    try {
      const payload = {
        topic: generated.topic || topic.trim() || 'Untitled post',
        tone,
        language,
        platforms: generated.platforms,
        generalTips: generated.generalTips,
        imageAnalysis: generated.imageAnalysis,
        status,
        scheduledAt: status === 'scheduled' ? new Date(scheduleDate).toISOString() : null,
      };
      const url = currentPlanId ? `/api/social-caption/posts?id=${encodeURIComponent(currentPlanId)}` : '/api/social-caption/posts';
      const res = await fetch(url, {
        method: currentPlanId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.post) {
        showToast(data.error || 'Could not save post', 'error');
        return;
      }
      applyPostUpdate(data.post);
      setCurrentPlanId(data.post.id);
      showToast(status === 'scheduled' ? 'Post scheduled!' : 'Post saved!');
    } catch {
      showToast('Could not save post — please try again', 'error');
    } finally {
      setSavingPost(false);
    }
  };

  const updatePostStatus = async (post: SavedPost, status: 'saved' | 'scheduled' | 'posted', scheduledAt?: string) => {
    try {
      const res = await fetch(`/api/social-caption/posts?id=${encodeURIComponent(post.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, scheduledAt }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.post) {
        showToast(data.error || 'Could not update post', 'error');
        return;
      }
      applyPostUpdate(data.post);
      showToast(status === 'posted' ? 'Marked as posted' : status === 'scheduled' ? 'Schedule updated' : 'Moved to saved');
    } catch {
      showToast('Could not update post', 'error');
    }
  };

  const deletePost = async (id: string) => {
    try {
      const res = await fetch(`/api/social-caption/posts?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || 'Could not delete post', 'error');
        return;
      }
      setSavedPosts(prev => prev.filter(p => p.id !== id));
      if (currentPlanId === id) setCurrentPlanId(null);
      showToast('Post deleted');
    } catch {
      showToast('Could not delete post', 'error');
    }
  };

  const openSavedPost = (post: SavedPost) => {
    setGenerated({
      topic: post.topic,
      imageAnalysis: post.imageAnalysis || undefined,
      platforms: Array.isArray(post.platforms) ? post.platforms : [],
      generalTips: Array.isArray(post.generalTips) ? post.generalTips : [],
    });
    setTopic(post.topic);
    setSelectedHooks({});
    setCurrentPlanId(post.id);
    if (post.scheduledAt) {
      const d = new Date(post.scheduledAt);
      const pad = (n: number) => String(n).padStart(2, '0');
      setScheduleDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
    }
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const statusStyle: Record<string, string> = {
    saved: 'bg-gray-100 text-gray-600',
    scheduled: 'bg-purple-100 text-purple-700',
    posted: 'bg-emerald-100 text-emerald-700',
  };

  const tones = [
    { value: 'engaging', label: 'Engaging & Fun' },
    { value: 'professional', label: 'Professional' },
    { value: 'casual', label: 'Casual & Friendly' },
    { value: 'bold', label: 'Bold & Viral' },
    { value: 'educational', label: 'Educational' },
    { value: 'inspirational', label: 'Inspirational' },
  ];

  const languages = [
    { value: 'english', label: 'English' },
    { value: 'hinglish', label: 'Hinglish' },
    { value: 'hindi', label: 'हिंदी (Hindi)' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-4 sm:mb-8">
          <div className="flex items-center gap-3 mb-1 sm:mb-2">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 ring-1 ring-violet-200 flex items-center justify-center shrink-0">
              <NextImage src="/ainos-alpha.png" alt="AINOS" width={28} height={28} className="w-6 h-6 sm:w-7 sm:h-7" priority />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 leading-tight">Social Media Captions</h1>
              <p className="text-xs sm:text-sm mt-0.5 text-gray-600">Add a photo, reel or topic. Get ready-to-post captions for each platform.</p>
            </div>
          </div>
        </motion.div>

        {/* Input Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 mb-4 sm:mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Left: Inputs + Upload */}
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">1. What are you posting?</h2>
                <p className="text-xs text-gray-500 mt-0.5">Upload a photo or reel, or just type a topic.</p>
              </div>
              {/* Media Upload Area */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-purple-500" /> Upload Image or Video
                </label>
                {!uploadedMedia ? (
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
                    role="button"
                    tabIndex={0}
                    aria-label="Upload image or video file"
                    className={`relative border-2 border-dashed rounded-xl p-4 sm:p-6 text-center cursor-pointer transition-all outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                      dragOver
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-300 hover:border-purple-400 bg-gray-50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
                    />
                    <Upload className={`w-8 h-8 mx-auto mb-2 ${dragOver ? 'text-purple-500' : 'text-gray-400'}`} />
                    <p className="text-sm font-medium text-gray-600">
                      {dragOver ? 'Drop your file here' : 'Drag & drop or click to upload'}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-1">Images (JPG, PNG, WebP) &amp; Videos (MP4, MOV) up to 50MB</p>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                    {uploadedMedia.type === 'image' ? (
                      <img src={uploadedMedia.preview} alt={`Uploaded ${uploadedMedia.type}: ${uploadedMedia.file.name}`} className="w-full h-32 sm:h-40 object-cover" />
                    ) : (
                      <video src={uploadedMedia.preview} className="w-full h-32 sm:h-40 object-cover" controls muted aria-label={`Uploaded video: ${uploadedMedia.file.name}`} />
                    )}
                    <button onClick={removeMedia}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 transition-colors"
                      aria-label="Remove uploaded media">
                      <X className="w-4 h-4 text-white" />
                    </button>
                    <button onClick={rescanMedia} disabled={analyzing}
                      className="absolute top-2 right-11 p-1.5 rounded-full bg-black/60 hover:bg-black/80 disabled:opacity-40 transition-colors"
                      aria-label="Re-scan media with AI"
                      title="Re-scan with AI">
                      <RefreshCw className={`w-4 h-4 text-white ${analyzing ? 'animate-spin' : ''}`} />
                    </button>
                    <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/60">
                      {uploadedMedia.type === 'image' ? <ImageIcon className="w-3 h-3 text-white" /> : <Film className="w-3 h-3 text-white" />}
                      <span className="text-[10px] text-white font-medium">{uploadedMedia.file.name}</span>
                    </div>
                    {analyzing && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 backdrop-blur-sm">
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                        <p className="text-xs font-medium text-white">
                          AI is scanning your {uploadedMedia.type === 'video' ? 'reel' : 'image'}...
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* What the AI detected */}
                {scanInfo && !analyzing && (uploadedMedia !== null) && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                      <CheckCircle2 className="w-3 h-3" /> AI detected
                    </span>
                    {scanInfo.niche && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-700">{scanInfo.niche}</span>
                    )}
                    {scanInfo.mood && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-pink-100 text-pink-700">{scanInfo.mood}</span>
                    )}
                    {(scanInfo.detectedObjects || []).slice(0, 4).map((o, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">{o}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Topic */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-purple-500" /> What&apos;s your content about? {uploadedMedia ? '(optional)' : ''}
                  {analyzing && <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-normal text-purple-500"><Loader2 className="w-3 h-3 animate-spin" /> auto-filling</span>}
                </label>
                <input
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  placeholder={uploadedMedia ? 'Edit freely or leave blank' : 'e.g., New product launch, Behind the scenes, Tutorial...'}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-purple-500" /> Describe your video/image (optional)
                </label>
                <textarea
                  value={videoDescription}
                  onChange={e => setVideoDescription(e.target.value)}
                  placeholder={uploadedMedia ? 'Edit freely or describe in your own words' : 'What happens in your video? What does your image show?'}
                  rows={2}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 resize-none"
                />
              </div>

              {/* Tone */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Workflow className="w-3.5 h-3.5 text-purple-500" /> Tone
                </label>
                <div className="flex flex-wrap gap-2">
                  {tones.map(t => (
                    <button key={t.value} onClick={() => setTone(t.value)}
                      aria-pressed={tone === t.value}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        tone === t.value ? 'bg-purple-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption Language */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-purple-500" /> Caption Language
                </label>
                <div className="flex flex-wrap gap-2">
                  {languages.map(l => (
                    <button key={l.value} onClick={() => setLanguage(l.value)}
                      aria-pressed={language === l.value}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        language === l.value ? 'bg-purple-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}>
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Platform Selection */}
            <div>
              <h2 className="text-sm font-semibold text-gray-900">2. Where will you post?</h2>
              <p className="text-xs text-gray-500 mt-0.5 mb-3">Pick the platforms you want captions for.</p>
              <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-purple-500" /> Platforms
              </label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(platformConfig).map(([key, config]) => {
                  const Icon = config.icon;
                  const isSelected = selectedPlatforms.includes(key);
                  return (
                    <button key={key} onClick={() => togglePlatform(key)}
                      aria-pressed={isSelected}
                      className={`flex items-center gap-2 sm:gap-2.5 p-2.5 sm:p-3 rounded-xl border text-left transition-all ${
                        isSelected ? `${config.bgColor} border-2` : 'bg-gray-50 border-gray-200 opacity-50'
                      }`}>
                      <Icon className={`w-5 h-5 shrink-0 ${config.color}`} />
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${config.color}`}>{config.label}</p>
                        <p className="text-[10px] text-gray-400">≤ {config.maxChars.toLocaleString()} chars</p>
                      </div>
                      {isSelected && <Check className="w-4 h-4 ml-auto text-emerald-500" />}
                    </button>
                  );
                })}
              </div>

              {/* How it works note */}
              <div className="mt-4 bg-gray-50 rounded-xl p-4 border border-gray-200">
                <p className="text-xs text-gray-600 leading-relaxed">
                  Each platform gets its own caption that fits the character limit, plus hook options and hashtags. You can save it or schedule it below the results.
                </p>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-100">
            <button onClick={handleGenerate}
              aria-busy={generating || analyzing}
              disabled={generating || analyzing || selectedPlatforms.length === 0 || (!topic.trim() && !videoDescription.trim() && !uploadedMedia)}
              className="w-full py-3 sm:py-3.5 rounded-xl text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-purple-600/20">
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="truncate">Scanning media...</span>
                </>
              ) : generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="truncate">Writing captions...</span>
                </>
              ) : (
                <>
                  <Star className="w-4 h-4 shrink-0" />
                  <span>3. Generate captions</span>
                </>
              )}
            </button>
            {selectedPlatforms.length === 0 && (
              <p className="mt-2 text-center text-[11px] text-amber-600">Select at least one platform to generate captions</p>
            )}
            {selectedPlatforms.length > 0 && (
              <p className="mt-2 text-center text-[11px] text-gray-500">
                {selectedPlatforms.length} caption{selectedPlatforms.length === 1 ? '' : 's'} × {creditsPerCaption} credits = <span className="font-semibold text-gray-700">{creditsForRun} credits</span>
              </p>
            )}
          </div>
        </motion.div>

        {/* Generating Animation */}
        {generating && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 mb-4 sm:mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-purple-600/25 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-white animate-spin" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Writing your captions...</p>
                <p className="text-xs text-gray-500">One caption per platform, with hooks and hashtags</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Generated Results */}
        <AnimatePresence>
          {generated && !generating && (
            <motion.div ref={resultsRef} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              {/* AI Vision Analysis — hidden per user request. To re-enable, replace this comment with the original block:
                  {generated?.imageAnalysis && (
                    <div className="...border-violet-200...">
                      <h3>AI Vision Analysis</h3>
                      <p>{generated.imageAnalysis}</p>
                    </div>
                  )} */}
              {false && null}

              {/* Vision fallback note */}
              {generated.visionFailed && (
                <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 mb-4 sm:mb-6 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-700 leading-relaxed">
                    AI media scan is temporarily unavailable, so captions were crafted from your topic &amp; description. Edit them above or regenerate in a few minutes.
                  </p>
                </div>
              )}

              {/* General Tips */}
              {(generated.generalTips?.length ?? 0) > 0 && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-200 p-4 sm:p-5 mb-4 sm:mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-amber-900">Quick tips</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {(generated.generalTips ?? []).map((tip, i) => (
                      <p key={i} className="text-xs text-amber-800 flex items-start gap-1.5">
                        <span className="text-amber-500 mt-0.5">•</span> {tip}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Platform Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {generated.platforms.map((p, i) => {
                  const config = platformConfig[p.platform];
                  if (!config) return null;
                  const Icon = config.icon;
                  const fullCaption = getFullCaption(p);
                  const fullLength = getFullLength(p);
                  const isCopied = copiedPlatform === p.platform;
                  const hooks = p.hooks ?? [];
                  const hashtags = p.hashtags ?? [];
                  const selectedHookIdx = selectedHooks[p.platform] ?? 0;

                  return (
                    <motion.div key={p.platform} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                      className={`rounded-2xl border p-4 sm:p-5 ${config.bgColor}`}>
                      {/* Platform Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-5 h-5 ${config.color}`} />
                          <div>
                            <h3 className={`text-sm font-bold ${config.color}`}>{config.label}</h3>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {p.limit ? (
                            <span className={`text-[10px] font-semibold tabular-nums ${fullLength > p.limit ? 'text-amber-600' : 'text-gray-400'}`}>
                              {fullLength}/{p.limit}
                            </span>
                          ) : null}
                          <button onClick={() => handleCopy(p.platform, fullCaption)}
                            className="p-1.5 rounded-lg bg-white hover:bg-gray-100 transition-colors"
                            aria-label={`Copy full ${config.label} caption`} title="Copy full caption">
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
                          </button>
                        </div>
                      </div>

                      {/* Hooks — tap to pick the one included in the copied caption */}
                      {hooks.length > 0 && (
                        <div className="mb-3">
                          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Hooks — tap to use in copy</p>
                          <div className="space-y-1">
                            {hooks.map((hook, j) => (
                              <button key={j} onClick={() => setSelectedHooks(prev => ({ ...prev, [p.platform]: j }))}
                                className={`w-full text-left text-xs rounded-lg px-3 py-1.5 transition-all border ${
                                  selectedHookIdx === j
                                    ? 'bg-purple-50 border-purple-300 text-purple-700 font-semibold'
                                    : 'bg-white/50 border-transparent text-gray-700 hover:border-purple-200'
                                }`}>
                                {hook}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Caption */}
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Caption</p>
                          {p.caption && (
                            <button onClick={() => handleCopy(`${p.platform}-caption`, p.caption)}
                              className="p-1 rounded-md hover:bg-white/70 transition-colors"
                              aria-label={`Copy ${config.label} caption only`} title="Copy caption only">
                              {copiedPlatform === `${p.platform}-caption` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-gray-400" />}
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-gray-700 bg-white/50 rounded-lg px-3 py-2 leading-relaxed whitespace-pre-wrap">{p.caption || '—'}</p>
                        {p.trimmed && (
                          <p className="mt-1.5 text-[10px] text-amber-600 leading-relaxed">
                            Shortened to fit {config.label}'s character limit — read it through before posting.
                          </p>
                        )}
                      </div>

                      {/* Hashtags */}
                      {hashtags.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Hashtags</p>
                            <button onClick={() => handleCopy(`${p.platform}-hashtags`, hashtags.join(' '))}
                              className="p-1 rounded-md hover:bg-white/70 transition-colors"
                              aria-label={`Copy ${config.label} hashtags only`} title="Copy hashtags only">
                              {copiedPlatform === `${p.platform}-hashtags` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-gray-400" />}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {hashtags.map((tag, j) => (
                              <span key={j} className="px-2 py-0.5 rounded-md text-[10px] bg-white/50 text-gray-600 font-medium">{tag}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Share — phone share sheet on mobile; on desktop, opens the
                          platform with the caption copied, ready to paste */}
                      <div className="mt-4 flex items-center gap-2">
                        <button onClick={() => shareCaption(p.platform, fullCaption)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 transition-colors"
                          aria-label={`Share ${config.label} caption`}>
                          <Share2 className="w-3.5 h-3.5" /> Share caption
                        </button>
                        <button onClick={() => shareCaption('whatsapp', fullCaption)}
                          className="px-2.5 py-2 rounded-xl flex items-center justify-center bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 transition-colors"
                          aria-label="Share caption on WhatsApp" title="Share on WhatsApp">
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Save or schedule */}
              <div className="mt-6 bg-white rounded-2xl border border-gray-200 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-purple-600" />
                    <h3 className="text-sm font-semibold text-gray-900">Save or schedule this post</h3>
                  </div>
                  {currentPlanId && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Saved to your account</span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="datetime-local"
                    value={scheduleDate}
                    onChange={e => setScheduleDate(e.target.value)}
                    aria-label="Schedule date and time"
                    className="flex-1 px-3 py-2.5 rounded-xl text-sm bg-gray-50 border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                  />
                  <button onClick={() => saveCurrentPost('scheduled')} disabled={savingPost}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors">
                    {savingPost ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />} Schedule post
                  </button>
                  <button onClick={() => saveCurrentPost('saved')} disabled={savingPost}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors">
                    <Bookmark className="w-4 h-4" /> Save for later
                  </button>
                </div>
                <p className="text-[11px] text-gray-500 mt-2">Scheduling saves the captions with a reminder date; you post them from your own apps. Reopen or reschedule any time from Saved &amp; scheduled below.</p>
              </div>

              {/* Regenerate */}
              <div className="mt-6 flex justify-center">
                <button onClick={handleGenerate}
                  className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 transition-colors">
                  <RefreshCw className="w-4 h-4" /> Regenerate Captions
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Saved & scheduled */}
        {!postsLoading && savedPosts.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 sm:mt-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-900">Saved &amp; scheduled</h2>
              <span className="text-xs text-gray-500">{savedPosts.length} {savedPosts.length === 1 ? 'post' : 'posts'}</span>
            </div>
            <div className="space-y-3">
              {savedPosts.map(post => {
                const platforms = Array.isArray(post.platforms) ? post.platforms : [];
                const statusLabel = post.status === 'posted' ? 'Posted' : post.status === 'scheduled' ? 'Scheduled' : 'Saved';
                return (
                  <div key={post.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900 truncate max-w-full">{post.topic}</p>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusStyle[post.status] || statusStyle.saved}`}>{statusLabel}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap mt-1.5 text-[11px] text-gray-500">
                        {post.status === 'scheduled' && post.scheduledAt && (
                          <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {formatWhen(post.scheduledAt)}</span>
                        )}
                        {post.status === 'posted' && post.postedAt && (
                          <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> Posted {formatWhen(post.postedAt)}</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          {platforms.slice(0, 4).map(p => platformConfig[p.platform]?.label || p.platform).join(' · ')}
                          {platforms.length > 4 ? ` +${platforms.length - 4}` : ''}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                      {post.status === 'scheduled' && post.scheduledAt && (
                        <input
                          type="datetime-local"
                          value={(() => { const d = new Date(post.scheduledAt); const pad = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; })()}
                          onChange={e => { if (e.target.value) updatePostStatus(post, 'scheduled', new Date(e.target.value).toISOString()); }}
                          aria-label={`Reschedule ${post.topic}`}
                          className="px-2.5 py-1.5 rounded-lg text-xs bg-gray-50 border border-gray-200 text-gray-700"
                        />
                      )}
                      <button onClick={() => openSavedPost(post)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 transition-colors">
                        Open
                      </button>
                      {post.status !== 'posted' && (
                        <button onClick={() => updatePostStatus(post, 'posted')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors">
                          Mark posted
                        </button>
                      )}
                      <button onClick={() => deletePost(post.id)} aria-label={`Delete ${post.topic}`}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {!generated && !generating && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-center py-10 sm:py-16 bg-white rounded-2xl border border-gray-200">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 ring-1 ring-violet-200 flex items-center justify-center mx-auto mb-4">
              <NextImage src="/ainos-alpha.png" alt="AINOS" width={40} height={40} className="w-9 h-9" />
            </div>
            <p className="text-base sm:text-lg font-semibold text-gray-900 mb-1">What are you posting today?</p>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto px-4">
              Add a photo or reel, or type a topic above. You&apos;ll get a caption, hooks and hashtags for every platform you pick.
            </p>
            <div className="flex items-center justify-center gap-4 mt-6">
              {[Instagram, Video, Youtube, Linkedin, Twitter, Facebook].map((Icon, i) => (
                <div key={i} className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-gray-400" />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 50, x: '-50%' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-4 sm:bottom-6 left-1/2 z-[100] flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl shadow-2xl max-w-[90vw]"
            style={{ background: toast.type === 'success' ? 'hsl(142 76% 36%)' : 'hsl(0 72% 51%)', color: 'white' }}>
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

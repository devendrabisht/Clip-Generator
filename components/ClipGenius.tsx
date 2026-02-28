'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import AuthModal from './AuthModal';
import { 
  Youtube, 
  Instagram, 
  Scissors, 
  Sparkles, 
  ArrowRight, 
  Play, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Calendar,
  Share2,
  Plus,
  Download,
  Check,
  User as UserIcon,
  LogOut
} from 'lucide-react';
import { analyzeVideoHighlights, Highlight } from '@/lib/gemini';
import { User } from '@supabase/supabase-js';

interface VideoInfo {
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  author: string;
}

export default function ClipGenius() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedClips, setSelectedClips] = useState<number[]>([]);
  const [step, setStep] = useState<'input' | 'analyze' | 'results'>('input');
  const [authStatus, setAuthStatus] = useState({ google: false, instagram: false });
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setAuthStatus(prev => ({ ...prev, [event.data.provider]: true }));
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleConnect = async (provider: 'google' | 'instagram') => {
    try {
      const res = await fetch(`/api/auth/url?provider=${provider}`);
      const { url } = await res.json();
      window.open(url, 'oauth_popup', 'width=600,height=700');
    } catch (err) {
      console.error('Auth error:', err);
    }
  };

  const fetchVideoInfo = async () => {
    if (!url) return;
    setLoading(true);
    try {
      const res = await fetch('/api/video-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setVideoInfo(data);
      setStep('analyze');
    } catch (err) {
      alert('Failed to fetch video info. Please check the URL.');
    } finally {
      setLoading(false);
    }
  };

  const startAnalysis = async () => {
    if (!videoInfo) return;
    setAnalyzing(true);
    try {
      const results = await analyzeVideoHighlights(videoInfo.description, "Transcript would go here in a production environment.");
      setHighlights(results);
      
      // Save to Supabase if user is logged in
      if (user) {
        const { error } = await supabase.from('projects').insert({
          user_id: user.id,
          video_url: url,
          title: videoInfo.title,
          thumbnail: videoInfo.thumbnail,
          highlights: results
        });
        if (error) console.error('Error saving project:', error);
      }

      setStep('results');
    } catch (err) {
      console.error(err);
      alert('AI Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleClip = (index: number) => {
    setSelectedClips(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const [processing, setProcessing] = useState(false);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);

  const processClips = async (type: 'clips' | 'trailer') => {
    setProcessing(true);
    try {
      const res = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          videoUrl: url, 
          clips: selectedClips.map(i => highlights[i]),
          type 
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setProcessedUrl(data.downloadUrl);
      alert(`${type === 'trailer' ? 'Trailer' : 'Clips'} processed successfully!`);
    } catch (err) {
      console.error(err);
      alert('Processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      
      {/* Header */}
      <header className="border-b border-white/10 p-6 flex items-center justify-between backdrop-blur-md sticky top-0 z-50 bg-black/50">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Scissors className="text-black w-6 h-6" />
          </div>
          <span className="font-display text-2xl font-bold tracking-tighter">CLIPGENIUS<span className="text-emerald-500">.AI</span></span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 mr-4 border-r border-white/10 pr-4">
            <button 
              onClick={() => handleConnect('google')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${authStatus.google ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-white/5 hover:bg-white/10 border border-white/10'}`}
            >
              <Youtube className="w-4 h-4" />
              {authStatus.google ? 'YouTube' : 'Connect'}
            </button>
            <button 
              onClick={() => handleConnect('instagram')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${authStatus.instagram ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-white/5 hover:bg-white/10 border border-white/10'}`}
            >
              <Instagram className="w-4 h-4" />
              {authStatus.instagram ? 'Instagram' : 'Connect'}
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
                <UserIcon className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-medium truncate max-w-[100px]">{user.email}</span>
              </div>
              <button 
                onClick={() => supabase.auth.signOut()}
                className="p-2 text-white/40 hover:text-white transition-all"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setIsAuthModalOpen(true)}
              className="px-6 py-2 bg-emerald-500 text-black rounded-full font-bold text-sm hover:bg-emerald-400 transition-all"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-8">
        <AnimatePresence mode="wait">
          {step === 'input' && (
            <motion.div 
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <h1 className="text-6xl md:text-8xl font-display font-bold tracking-tight mb-6 leading-[0.9]">
                LONG VIDEO TO <br />
                <span className="text-emerald-500 italic">VIRAL SHORTS</span>
              </h1>
              <p className="text-white/60 text-xl max-w-2xl mb-12">
                Our AI analyzes your YouTube videos to find the most engaging moments, 
                automatically crops them for vertical viewing, and schedules them for you.
              </p>

              <div className="w-full max-w-3xl relative group">
                <input 
                  type="text" 
                  placeholder="Paste YouTube Video URL here..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-white/5 border-2 border-white/10 rounded-3xl px-8 py-6 text-xl focus:outline-none focus:border-emerald-500 transition-all pr-40"
                />
                <button 
                  onClick={fetchVideoInfo}
                  disabled={loading || !url}
                  className="absolute right-3 top-3 bottom-3 bg-emerald-500 hover:bg-emerald-400 text-black px-8 rounded-2xl font-bold flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Sparkles className="w-5 h-5" /> Generate</>}
                </button>
              </div>

              <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
                {[
                  { icon: Sparkles, title: "AI Detection", desc: "Our AI finds the 'hook' and the most viral segments automatically." },
                  { icon: Scissors, title: "Auto-Crop", desc: "Perfectly centered vertical video for Reels, Shorts, and TikTok." },
                  { icon: Calendar, title: "Smart Schedule", desc: "Post at peak times to maximize reach and engagement." }
                ].map((item, i) => (
                  <div key={i} className="p-8 bg-white/5 border border-white/10 rounded-3xl text-left hover:bg-white/10 transition-all">
                    <item.icon className="w-10 h-10 text-emerald-500 mb-4" />
                    <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                    <p className="text-white/50">{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 'analyze' && videoInfo && (
            <motion.div 
              key="analyze"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="py-12"
            >
              <div className="bg-white/5 border border-white/10 rounded-[40px] overflow-hidden flex flex-col md:flex-row">
                <div className="md:w-1/2 relative aspect-video">
                  <Image 
                    src={videoInfo.thumbnail} 
                    alt={videoInfo.title} 
                    fill 
                    className="object-cover" 
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30">
                      <Play className="w-8 h-8 fill-white" />
                    </div>
                  </div>
                </div>
                <div className="md:w-1/2 p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-emerald-500 mb-4">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="uppercase tracking-widest text-xs font-bold">Video Imported</span>
                  </div>
                  <h2 className="text-4xl font-display font-bold mb-4 leading-tight">{videoInfo.title}</h2>
                  <div className="flex items-center gap-4 text-white/50 mb-8">
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {Math.floor(videoInfo.duration / 60)}:{(videoInfo.duration % 60).toString().padStart(2, '0')}</span>
                    <span>•</span>
                    <span>{videoInfo.author}</span>
                  </div>
                  
                  <button 
                    onClick={startAnalysis}
                    disabled={analyzing}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-black py-6 rounded-2xl font-bold text-xl flex items-center justify-center gap-3 transition-all disabled:opacity-50"
                  >
                    {analyzing ? (
                      <><Loader2 className="w-6 h-6 animate-spin" /> Analyzing Highlights...</>
                    ) : (
                      <><Sparkles className="w-6 h-6" /> Find Viral Moments</>
                    )}
                  </button>
                  <p className="text-center text-white/40 mt-4 text-sm">
                    AI will scan the transcript and metadata to identify the best clips.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {step === 'results' && (
            <motion.div 
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-12"
            >
              <div className="flex items-center justify-between mb-12">
                <div>
                  <h2 className="text-4xl font-display font-bold mb-2">AI Generated Clips</h2>
                  <p className="text-white/50">We found {highlights.length} potential viral segments from your video.</p>
                </div>
                <div className="flex gap-4">
                  {processedUrl ? (
                    <a 
                      href={processedUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-8 py-3 bg-emerald-500 text-black rounded-xl font-bold hover:bg-emerald-400 transition-all flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Download Result
                    </a>
                  ) : (
                    <>
                      <button 
                        onClick={() => processClips('trailer')}
                        disabled={processing || selectedClips.length < 2}
                        className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all flex items-center gap-2 disabled:opacity-50"
                      >
                        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create Trailer
                      </button>
                      <button 
                        onClick={() => processClips('clips')}
                        disabled={processing || selectedClips.length === 0}
                        className="px-8 py-3 bg-emerald-500 text-black rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 flex items-center gap-2"
                      >
                        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Scissors className="w-4 h-4" /> Process {selectedClips.length} Clips</>} <ArrowRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {highlights.map((highlight, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => toggleClip(i)}
                    className={`group cursor-pointer relative bg-white/5 border-2 rounded-[32px] overflow-hidden transition-all ${selectedClips.includes(i) ? 'border-emerald-500 ring-4 ring-emerald-500/20' : 'border-white/10 hover:border-white/20'}`}
                  >
                    <div className="aspect-[9/16] bg-zinc-900 relative">
                      {/* Vertical Preview Mock */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                         <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
                            <Play className="w-6 h-6 fill-white" />
                         </div>
                         <span className="text-xs uppercase tracking-widest text-white/40 mb-2">Preview Clip {i + 1}</span>
                         <div className="text-emerald-500 font-mono text-sm">
                           {Math.floor(highlight.start / 60)}:{(highlight.start % 60).toString().padStart(2, '0')} - {Math.floor(highlight.end / 60)}:{(highlight.end % 60).toString().padStart(2, '0')}
                         </div>
                      </div>
                      
                      <div className="absolute top-4 right-4 bg-emerald-500 text-black text-[10px] font-bold px-2 py-1 rounded-full">
                        {highlight.score}% VIRAL
                      </div>

                      {selectedClips.includes(i) && (
                        <div className="absolute top-4 left-4 bg-emerald-500 text-black p-1 rounded-full">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    
                    <div className="p-6">
                      <h3 className="text-xl font-bold mb-2 line-clamp-1">{highlight.title}</h3>
                      <p className="text-white/50 text-sm line-clamp-2 mb-4">{highlight.description}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-2">
                          <button className="p-2 bg-white/5 rounded-lg hover:bg-white/10 transition-all">
                            <Calendar className="w-4 h-4 text-white/60" />
                          </button>
                          <button className="p-2 bg-white/5 rounded-lg hover:bg-white/10 transition-all">
                            <Share2 className="w-4 h-4 text-white/60" />
                          </button>
                        </div>
                        <span className="text-white/30 text-xs font-mono">{highlight.end - highlight.start}s</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 p-12 mt-20">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 opacity-50">
            <div className="w-6 h-6 bg-white rounded-lg flex items-center justify-center">
              <Scissors className="text-black w-4 h-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tighter uppercase">ClipGenius</span>
          </div>
          <div className="flex gap-8 text-white/40 text-sm">
            <a href="#" className="hover:text-white transition-all">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-all">Terms of Service</a>
            <a href="#" className="hover:text-white transition-all">API Status</a>
            <a href="#" className="hover:text-white transition-all">Contact</a>
          </div>
          <p className="text-white/20 text-xs">© 2026 ClipGenius AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

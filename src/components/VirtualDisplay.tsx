import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Zap, Facebook, Twitter, Instagram } from 'lucide-react';

interface ModelProps {
  imageUrl: string | null;
  loading?: boolean;
}

export const VirtualDisplay: React.FC<ModelProps> = ({ imageUrl, loading }) => {
  
  const handleShare = (platform: 'facebook' | 'twitter' | 'instagram') => {
    // In a real app, you might want to share a permanent URL.
    // For this demo, we share the current page URL.
    const shareUrl = window.location.href;
    const text = "Check out my neural try-on from PSSR Neural Atelier!";
    
    switch (platform) {
      case 'facebook':
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
        break;
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
        break;
      case 'instagram':
        // Instagram doesn't have a direct share URL for web, so we can alert or suggest copy link
        alert("To share on Instagram, download the image and upload it to your story or post!");
        break;
    }
  };

  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    if (loading) {
      setProgress(0);
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 99) return 99;
          return prev + 1;
        });
      }, 150); // Roughly 15 seconds to reach 100%
      return () => clearInterval(interval);
    } else {
      setProgress(0);
    }
  }, [loading]);

  return (
    <div className="w-full h-full min-h-[500px] relative rounded-3xl overflow-hidden glass neo-glow flex items-center justify-center p-8 bg-black/40">
      <AnimatePresence mode="wait">
        {imageUrl ? (
          <motion.div 
            key="2d"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full flex items-center justify-center group"
          >
            <img 
              src={imageUrl} 
              alt="Neural Output" 
              className="max-h-full max-w-full rounded-2xl object-cover shadow-2xl"
              referrerPolicy="no-referrer"
            />
            
            {/* Elegant overlay for finished state */}
            {!loading && (
              <>
                <div className="absolute top-4 left-4 flex items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-1.5 glass rounded-full text-[10px] font-mono text-brand-primary">
                    <ShieldCheck size={14} />
                    VERIFIED FIT
                  </div>
                </div>

                {/* Social Share Buttons */}
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 p-2 glass rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none group-hover:pointer-events-auto"
                >
                  <button 
                    onClick={() => handleShare('facebook')}
                    className="w-10 h-10 rounded-xl bg-white/5 hover:bg-brand-primary/20 text-white hover:text-brand-primary transition-all flex items-center justify-center pointer-events-auto"
                    title="Share on Facebook"
                  >
                    <Facebook size={18} />
                  </button>
                  <button 
                    onClick={() => handleShare('twitter')}
                    className="w-10 h-10 rounded-xl bg-white/5 hover:bg-brand-primary/20 text-white hover:text-brand-primary transition-all flex items-center justify-center pointer-events-auto"
                    title="Share on Twitter"
                  >
                    <Twitter size={18} />
                  </button>
                  <button 
                    onClick={() => handleShare('instagram')}
                    className="w-10 h-10 rounded-xl bg-white/5 hover:bg-brand-primary/20 text-white hover:text-brand-primary transition-all flex items-center justify-center pointer-events-auto"
                    title="Share on Instagram"
                  >
                    <Instagram size={18} />
                  </button>
                </motion.div>
              </>
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-6 text-center"
          >
            <div className="w-24 h-24 rounded-full bg-brand-primary/5 flex items-center justify-center border border-brand-primary/20 animate-pulse">
              <Zap className="text-brand-primary/40" size={40} />
            </div>
            <div className="space-y-2">
              <h4 className="text-white/60 font-display text-lg">Awaiting Persona</h4>
              <p className="text-white/20 text-xs font-mono uppercase tracking-widest">Connect Identity to Begin</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl z-10 p-12 overflow-hidden">
          {/* Neural Grid Effect */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(0, 242, 255, 0.1) 1px, transparent 0)', backgroundSize: '40px 40px' }} />
          </div>

          {/* Scanning Line */}
          <motion.div 
            initial={{ top: "-10%" }}
            animate={{ top: "110%" }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-brand-primary/50 to-transparent blur-[2px] z-20"
          />

          <div className="flex flex-col items-center max-w-md w-full relative z-30">
            {/* Spinning Neural Core */}
            <div className="relative mb-12">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="w-32 h-32 rounded-full border-2 border-dashed border-brand-primary/30"
              />
              <motion.div 
                animate={{ rotate: -360 }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                className="absolute inset-2 rounded-full border border-brand-primary/20"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Zap className="text-brand-primary animate-pulse" size={32} />
              </div>
            </div>

            <div className="w-full text-center space-y-6">
              <div className="space-y-2">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <span className="text-4xl font-display font-black text-brand-primary tracking-tighter">
                    {progress}%
                  </span>
                  <p className="text-brand-primary font-mono text-[10px] uppercase tracking-[0.4em] font-bold mt-2">
                    NEURAL SYNTHESIS IN PROGRESS
                  </p>
                </motion.div>
                <p className="text-white/20 text-[9px] font-mono uppercase tracking-[0.2em]">PSSR Neural Engine v2.5</p>
              </div>

              {/* Enhanced Progress Bar */}
              <div className="relative h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  animate={{ width: `${progress}%` }}
                  transition={{ type: "spring", bounce: 0, duration: 0.5 }}
                  className="h-full bg-brand-primary shadow-[0_0_15px_rgba(0,242,255,0.8)]"
                />
                
                {/* Micro-segments for "digital" feel */}
                <div className="absolute inset-0 flex justify-between pointer-events-none">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="w-[1px] h-full bg-black/40" />
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center w-full">
                <span className="text-[8px] font-mono text-white/30 uppercase tracking-widest">Neural Link: Stable</span>
                <span className="text-[8px] font-mono text-white/30 uppercase tracking-widest">ETA: ~15s</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

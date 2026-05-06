import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Download, 
  Zap, 
  RefreshCw, 
  Camera,
  ChevronRight,
  Info,
  Facebook,
  ShieldCheck,
  History,
  Trash2,
  Binary,
  Bookmark,
  Save,
  Type,
  Sun,
  Moon
} from 'lucide-react';
import { VirtualDisplay } from './components/VirtualDisplay';
import { SelectionPanel, categories, genders } from './components/SelectionPanel';
import { generateVirtualTryOn } from './services/gemini';

interface HistoryItem {
  id: string;
  url: string;
  timestamp: number;
  config: {
    gender: string;
    categories: string[];
    styles: Record<string, string>;
  };
}

interface StylePreset {
  id: string;
  name: string;
  timestamp: number;
  config: {
    gender: string;
    categories: string[];
    styles: Record<string, string>;
  };
}

export default function App() {
  const [currentStep, setCurrentStep] = useState(0); // 0: Authentication, 1: Identity, 2: Selection, 3: Persona, 4: Studio
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [selectedGender, setSelectedGender] = useState(genders[0].id);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [focusedCategoryStudio, setFocusedCategoryStudio] = useState<string>('shirt');
  const [selectedStyles, setSelectedStyles] = useState<Record<string, string>>({});
  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [uploadedGems, setUploadedGems] = useState<Record<string, string | null>>({});
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [variations, setVariations] = useState<string[]>([]);
  const [variationCount, setVariationCount] = useState(1);
  const [quality, setQuality] = useState<'fast' | 'balanced' | 'studio'>('balanced');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [presets, setPresets] = useState<StylePreset[]>([]);
  const [showUploadWarning, setShowUploadWarning] = useState(false);

  const portraitInputRef = useRef<HTMLInputElement>(null);

  const [isProcessingIdentity, setIsProcessingIdentity] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('pssr_theme');
    return (saved as 'light' | 'dark') || 'dark';
  });

  // Handle theme persistence and application
  useEffect(() => {
    localStorage.setItem('pssr_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  // Load history and presets from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('pssr_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }

    const savedPresets = localStorage.getItem('pssr_presets');
    if (savedPresets) {
      try {
        setPresets(JSON.parse(savedPresets));
      } catch (e) {
        console.error('Failed to parse presets', e);
      }
    }
  }, []);

  // Save history and presets to localStorage when they change
  useEffect(() => {
    localStorage.setItem('pssr_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('pssr_presets', JSON.stringify(presets));
  }, [presets]);

  const saveCurrentAsPreset = () => {
    if (selectedCategories.length === 0) return;
    
    const name = prompt("Enter a name for this Neural Preset:", `Preset ${presets.length + 1}`);
    if (!name) return;

    const newPreset: StylePreset = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      timestamp: Date.now(),
      config: {
        gender: selectedGender,
        categories: [...selectedCategories],
        styles: { ...selectedStyles }
      }
    };

    setPresets(prev => [newPreset, ...prev]);
  };

  const loadPreset = (preset: StylePreset) => {
    setSelectedGender(preset.config.gender);
    setSelectedCategories(preset.config.categories);
    setSelectedStyles(preset.config.styles);
  };

  const deletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPresets(prev => prev.filter(p => p.id !== id));
  };

  const toggleCategory = (catId: string) => {
    setSelectedCategories(prev => {
      const exists = prev.includes(catId);
      if (exists) {
        return prev.filter(id => id !== catId);
      } else {
        const cat = categories.find(c => c.id === catId);
        if (cat && !selectedStyles[catId]) {
          setSelectedStyles(s => ({ ...s, [catId]: cat.styles[0] }));
        }
        return [...prev, catId];
      }
    });
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail || !password) {
      setLoginError('Please enter both credentials');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setIsAuthenticated(true);
      setLoading(false);
      setCurrentStep(1); // Go to Gender Selection
    }, 1500);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement> | { target: { files: FileList | null } }) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBaseImage(reader.result as string);
        setResultImage(null); 
        
        // Start identity synthesis animation
        setIsProcessingIdentity(true);
        setTimeout(() => {
          setIsProcessingIdentity(false);
          setCurrentStep(4); // Go to Studio Dashboard
        }, 3500);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerUploadWithWarning = () => {
    setShowUploadWarning(true);
  };

  const confirmUpload = () => {
    setShowUploadWarning(false);
    portraitInputRef.current?.click();
  };

  const handleGarmentUpload = (category: string, base64: string | null) => {
    setUploadedGems(prev => ({ ...prev, [category]: base64 }));
  };

  const handleTryOn = async () => {
    setLoading(true);
    setError(null);
    setVariations([]);
    try {
      const results: string[] = [];
      
      for (let i = 0; i < variationCount; i++) {
        // Build a jittered style prompt for comparison
        const jitteredStyle = selectedCategories
          .map(cat => `${cat}: ${selectedStyles[cat]}${i > 0 ? ` (Iteration variation #${i})` : ''}`)
          .join(', ');

        const url = await generateVirtualTryOn({
          gender: selectedGender,
          category: selectedCategories.length > 1 ? selectedCategories.join(' & ') : (selectedCategories[0] || 'outfit'),
          style: jitteredStyle,
          baseImage: baseImage || undefined,
          garments: uploadedGems,
          quality: quality
        });
        
        results.push(url);
        // Set the first one immediately to show progress
        if (i === 0) setResultImage(url);
      }
      
      setVariations(results);
      if (results[0]) setResultImage(results[0]);

      // Add each to history
      results.forEach(url => {
        const newItem: HistoryItem = {
          id: Math.random().toString(36).substr(2, 9),
          url: url,
          timestamp: Date.now(),
          config: {
            gender: selectedGender,
            categories: [...selectedCategories],
            styles: { ...selectedStyles }
          }
        };
        setHistory(prev => [newItem, ...prev].slice(0, 40)); 
      });

    } catch (err: any) {
      const errorMessage = err.message || '';
      if (errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('limit')) {
        setError('Neural Capacity Reached: You have exceeded the simulation quota. Please try again later or reduce the number of Variations/Fidelity.');
      } else {
        setError(err.message || 'Failed to generate try-on. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const downloadImage = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `pssr-tryon-multi.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const steps = [
    { name: 'Authentication', icon: Info },
    { name: 'Identity', icon: Info },
    { name: 'Atelier', icon: Zap },
    { name: 'Persona', icon: Camera },
    { name: 'Studio', icon: Zap }
  ];

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 4));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));

  return (
    <div className="min-h-screen pb-20 selection:bg-brand-primary/30">
      {/* Dynamic Header */}
      <header className="px-6 py-8 flex items-center justify-between border-b border-white/5 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center shadow-[0_0_20px_#00f2ff]">
            <Zap className="text-brand-dark" size={24} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-brand-text">PSSR</h1>
            <p className="text-[10px] font-mono text-brand-primary tracking-[0.2em] uppercase">Neural Atelier</p>
          </div>
        </div>

        {/* Progress Timeline */}
        <div className="hidden lg:flex items-center gap-2">
          {steps.map((step, i) => (
            <div key={i} className="flex items-center">
              <div 
                className={`w-2 h-2 rounded-full transition-all duration-500 ${
                  i <= currentStep ? 'bg-brand-primary scale-125 shadow-[0_0_10px_#00f2ff]' : 'bg-white/10'
                }`} 
              />
              {i < steps.length - 1 && (
                <div className={`w-8 h-[1px] ${i < currentStep ? 'bg-brand-primary/50' : 'bg-white/5'}`} />
              )}
            </div>
          ))}
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
            className="p-2.5 glass rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 group text-brand-primary"
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            {theme === 'light' ? <Moon size={18} className="group-hover:rotate-[20deg] transition-transform" /> : <Sun size={18} className="group-hover:rotate-90 transition-transform duration-500" />}
          </button>

          {isAuthenticated && (
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] font-mono text-brand-text opacity-30 uppercase tracking-widest">Identity Locked</span>
              <span className="text-xs text-brand-primary truncate max-w-[120px]">{userEmail}</span>
            </div>
          )}
          {currentStep > 0 && (
            <button 
              onClick={() => {
                setIsAuthenticated(false);
                setBaseImage(null);
                setResultImage(null);
                setSelectedCategories([]);
                setSelectedStyles({});
                setCurrentStep(0);
              }}
              className="p-2 text-brand-text opacity-30 hover:opacity-100 transition-opacity flex items-center gap-2 group"
            >
              <RefreshCw size={16} className="group-hover:rotate-180 transition-transform duration-500" />
              <span className="text-[10px] font-mono uppercase tracking-widest">Reset</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 mt-12 min-h-[60vh] flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {/* Step 0: Authentication (Initialize Persona) */}
          {currentStep === 0 && (
            <motion.div 
              key="step0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md mx-auto w-full"
            >
              <div className="text-center mb-10">
                <h2 className="text-5xl font-display font-black text-brand-text mb-2 tracking-tighter uppercase italic text-glow">Login</h2>
                <p className="text-brand-text opacity-50 text-xs">
                    Doesn't have an account yet? <button className="text-brand-primary font-bold hover:underline ml-1">Sign Up</button>
                </p>
              </div>

              <div className="glass p-10 rounded-[2.5rem] relative border border-white/5 backdrop-blur-xl">
                <form onSubmit={handleLogin} className="flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-mono text-brand-text opacity-50 uppercase tracking-widest px-1">Email Address</label>
                    <input 
                      type="email" 
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-brand-surface border border-brand-border rounded-2xl px-5 py-4 text-brand-text focus:outline-none focus:border-brand-primary transition-all placeholder:text-brand-text/20"
                    />
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[10px] font-mono text-brand-text opacity-50 uppercase tracking-widest">Password</label>
                      <button type="button" className="text-[10px] font-mono text-brand-primary uppercase hover:underline">Forgot Password?</button>
                    </div>
                    <input 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-brand-surface border border-brand-border rounded-2xl px-5 py-4 text-brand-text focus:outline-none focus:border-brand-primary transition-all placeholder:text-brand-text/20"
                    />
                    <p className="text-[9px] font-mono text-brand-text opacity-30 uppercase tracking-tighter mt-1 px-1">Enter 6 character or more</p>
                  </div>

                  <div className="flex items-center gap-2 px-1">
                    <input 
                      type="checkbox" 
                      id="remember" 
                      className="w-4 h-4 rounded-md border-white/10 bg-white/5 text-brand-primary focus:ring-brand-primary focus:ring-offset-0" 
                    />
                    <label htmlFor="remember" className="text-[10px] text-white/50 uppercase font-mono tracking-widest cursor-pointer select-none">Remember me</label>
                  </div>

                  {loginError && <p className="text-red-400 text-[10px] text-center font-mono uppercase">{loginError}</p>}
                  
                  <button 
                    type="submit"
                    disabled={loading}
                    className="w-full bg-white text-brand-dark py-5 rounded-2xl font-display font-bold text-lg mt-2 hover:bg-brand-primary transition-all flex items-center justify-center gap-2 group cursor-pointer shadow-xl shadow-white/5 active:scale-[0.98]"
                  >
                    {loading ? <RefreshCw className="animate-spin" size={20} /> : <>LOGIN</>}
                  </button>
                </form>

                <div className="mt-10">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="h-[1px] flex-1 bg-white/10" />
                    <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">login with</span>
                    <div className="h-[1px] flex-1 bg-white/10" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <button className="flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-[10px] font-bold uppercase tracking-widest text-white/80 group">
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 1.56-1.56 2.73-3.21 2.73-2.13 0-3.86-1.73-3.86-3.86s1.73-3.86 3.86-3.86c1.03 0 1.95.42 2.64 1.1l2.12-2.12C18.96 6.64 16.65 5.5 14 5.5 9.31 5.5 5.5 9.31 5.5 14s3.81 8.5 8.5 8.5c4.7 0 8.5-3.8 8.5-8.5 0-.4-.05-.79-.15-1.18z"/>
                      </svg>
                      Google
                    </button>
                    <button className="flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-[10px] font-bold uppercase tracking-widest text-white/80 group">
                      <Facebook size={16} />
                      Facebook
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 1: Gender Selection (Identity) */}
          {currentStep === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-7xl mx-auto w-full px-4"
            >
              <div className="relative mb-12">
                <motion.h2 
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-[8vw] font-display font-black leading-[0.8] tracking-tighter text-brand-text opacity-[0.03] absolute -top-8 -left-2 pointer-events-none select-none uppercase"
                >
                  Individuality
                </motion.h2>
                <div className="relative z-10">
                  <h2 className="text-2xl font-display font-bold text-brand-text mb-1 tracking-tight uppercase">Subject Persona</h2>
                  <p className="text-brand-text opacity-40 text-[8px] font-mono uppercase tracking-[0.3em]">Neural Identity Selection</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                {genders.map((g, i) => (
                  <motion.button
                    key={g.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => setSelectedGender(g.id)}
                    className={`group relative aspect-[4/5] rounded-[1.5rem] overflow-hidden transition-all duration-700 cursor-pointer ${
                      selectedGender === g.id 
                      ? 'ring-2 ring-brand-primary ring-offset-2 ring-offset-black scale-105 shadow-[0_0_30px_rgba(0,242,255,0.15)] dark-glow' 
                      : 'grayscale hover:grayscale-0'
                    }`}
                  >
                    <img 
                      src={(g as any).image} 
                      alt={g.name}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                    <div className="absolute inset-0 p-6 flex flex-col justify-end text-left">
                      <div className="mb-3">
                        <span className="text-[8px] font-mono text-brand-primary uppercase tracking-[0.4em] mb-1 block opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-4 group-hover:translate-y-0 text-glow text-right">
                          Select Archetype
                        </span>
                        <h3 className="text-2xl font-display font-bold text-white leading-tight mb-1 italic">
                          {g.name}
                        </h3>
                        <p className="text-[10px] text-white/50 font-light leading-relaxed max-w-[150px] opacity-0 group-hover:opacity-100 transition-all duration-700 delay-100 transform translate-y-4 group-hover:translate-y-0">
                          {(g as any).description}
                        </p>
                      </div>
                      <div className="h-0 group-hover:h-8 border-t border-white/10 transition-all duration-500 overflow-hidden flex items-center justify-between">
                        <span className="text-[8px] font-mono text-white/30 uppercase tracking-widest">Neural Identity Loaded</span>
                        <ChevronRight className="text-brand-primary" size={16} />
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
              
              <div className="mt-20 flex justify-between items-center border-t border-white/5 pt-12">
                <button 
                  onClick={prevStep} 
                  className="text-white/20 hover:text-white text-[10px] font-mono uppercase tracking-[0.3em] transition-all cursor-pointer italic underline underline-offset-8"
                >
                  Back to Security
                </button>
                <button 
                  onClick={nextStep}
                  className="px-12 py-5 bg-brand-primary text-brand-dark rounded-full font-display font-bold text-xl hover:scale-105 active:scale-95 transition-all shadow-[0_15px_30px_rgba(0,242,255,0.2)] flex items-center gap-3 neo-glow cursor-pointer"
                >
                  Enter Atelier
                  <ChevronRight size={24} />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Unified Selection & Synthesis (Atelier) */}
          {currentStep === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-7xl mx-auto w-full px-4"
            >
              <div className="relative mb-12 text-right">
                <motion.h2 
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="text-[8vw] font-display font-black leading-[0.8] tracking-tighter text-white/5 absolute -top-8 -right-4 pointer-events-none select-none uppercase"
                >
                  Atelier
                </motion.h2>
                <div className="relative z-10">
                  <h2 className="text-2xl font-display font-bold text-brand-text mb-1 tracking-tight">Apparel Category</h2>
                  <p className="text-brand-text opacity-40 text-[10px] font-mono uppercase tracking-[0.3em]">Neural Fabric Selection</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Left: Category Grid */}
                <div className="lg:col-span-5">
                  <h3 className="text-[10px] font-mono text-brand-text opacity-30 uppercase tracking-[0.2em] mb-6">Archive Collection</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {categories.map((cat, i) => {
                      const Icon = cat.icon;
                      const isSelected = selectedCategories.includes(cat.id);
                      return (
                        <motion.button
                          key={cat.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 }}
                          onClick={() => toggleCategory(cat.id)}
                          className={`group relative aspect-square rounded-2xl overflow-hidden transition-all duration-500 border-2 ${
                            isSelected ? 'border-brand-primary ring-2 ring-brand-primary/20 scale-105 z-10' : 'border-white/10 hover:border-white/30'
                          } cursor-pointer`}
                        >
                          <img 
                            src={uploadedGems[cat.id] || cat.image} 
                            alt={cat.name}
                            className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${
                              isSelected ? 'opacity-100 scale-110' : 'opacity-60 group-hover:opacity-100 grayscale brightness-75 group-hover:grayscale-0 group-hover:brightness-100'
                            }`}
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                          
                          {/* Fashion Center Module */}
                          <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
                            <div className={`w-10 h-10 rounded-[0.8rem] flex items-center justify-center transition-all duration-500 ${
                              isSelected ? 'bg-brand-primary text-brand-dark scale-110 shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'bg-brand-primary/80 text-brand-dark backdrop-blur-sm group-hover:scale-105'
                            }`}>
                              <Icon size={20} strokeWidth={2.5} />
                            </div>
                            <span className="mt-2 text-[8px] font-display font-black tracking-[0.2em] uppercase text-white drop-shadow-lg">
                              {cat.name}
                            </span>
                          </div>

                          {/* Corner Indicator (Dot) */}
                          <div className={`absolute top-2 right-2 w-4 h-4 rounded-full transition-all duration-500 border-2 border-brand-dark flex items-center justify-center ${
                            isSelected ? 'bg-brand-primary scale-110' : 'bg-white/20 group-hover:bg-white/40'
                          }`}>
                            <div className="w-1 h-1 bg-brand-dark rounded-full" />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Synthesis Details for Selections */}
                <div className="lg:col-span-7 space-y-8">
                  <h3 className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Neural Synthesis Details</h3>
                  
                  {selectedCategories.length === 0 ? (
                    <div className="h-64 glass rounded-3xl border border-white/5 flex flex-col items-center justify-center text-center p-8">
                      <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4">
                        <Info className="text-white/10" size={24} />
                      </div>
                      <p className="text-sm text-white/20 font-light">Select one or more items from the archive to begin synthesis.</p>
                    </div>
                  ) : (
                    <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {selectedCategories.map((catId) => {
                        const cat = categories.find(c => c.id === catId);
                        if (!cat) return null;
                        return (
                          <motion.div 
                            key={catId}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="glass p-6 rounded-2xl border-white/5 space-y-6"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                                  <cat.icon size={16} />
                                </div>
                                <h4 className="text-sm font-bold text-white uppercase tracking-wider">{cat.name}</h4>
                              </div>
                              <button 
                                onClick={() => toggleCategory(catId)}
                                className="text-[10px] font-mono text-white/20 hover:text-red-400 uppercase tracking-tighter"
                              >
                                Remove
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <h5 className="text-[9px] font-mono text-white/30 uppercase tracking-widest mb-3">Styles</h5>
                                <div className="flex flex-wrap gap-2">
                                  {cat.styles.map(s => (
                                    <button 
                                      key={s}
                                      onClick={() => setSelectedStyles(prev => ({ ...prev, [catId]: s }))}
                                      className={`px-3 py-1.5 rounded-full text-[10px] font-medium border transition-all ${
                                        selectedStyles[catId] === s 
                                        ? 'bg-white border-white text-brand-dark' 
                                        : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20'
                                      }`}
                                    >
                                      {s}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div 
                                onClick={() => {
                                  const input = document.createElement('input');
                                  input.type = 'file';
                                  input.accept = 'image/*';
                                  input.onchange = (e: any) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => handleGarmentUpload(catId, reader.result as string);
                                      reader.readAsDataURL(file);
                                    }
                                  };
                                  input.click();
                                }}
                                className={`h-28 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                                  uploadedGems[catId] 
                                  ? 'border-brand-primary bg-brand-primary/5' 
                                  : 'border-white/5 hover:border-brand-primary/20 bg-white/5'
                                }`}
                              >
                                {uploadedGems[catId] ? (
                                  <div className="relative w-full h-full p-2 group">
                                    <img src={uploadedGems[catId]!} className="w-full h-full object-contain" alt="Reference" />
                                    <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                      <div className="flex items-center gap-2 mb-1">
                                        <ShieldCheck size={12} className="text-brand-primary" />
                                        <span className="text-[10px] font-mono text-brand-primary uppercase tracking-widest font-black">Verified Fit</span>
                                      </div>
                                      <span className="text-[8px] font-mono text-white/60 uppercase tracking-tighter">Click to Replace</span>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <Upload size={16} className="text-white/20" />
                                    <span className="text-[9px] font-mono text-white/30 uppercase">Upload Reference</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                    <button onClick={prevStep} className="text-brand-text opacity-20 hover:opacity-100 text-[10px] font-mono uppercase tracking-widest cursor-pointer underline underline-offset-4 transition-opacity">Back to Identity</button>
                    <button 
                      onClick={nextStep}
                      disabled={selectedCategories.length === 0}
                      className={`px-10 py-4 rounded-2xl font-display font-bold transition-all flex items-center gap-2 ${
                        selectedCategories.length > 0 
                        ? 'bg-brand-primary text-brand-dark shadow-[0_10px_30px_rgba(0,242,255,0.2)] hover:scale-105' 
                        : 'bg-white/5 text-white/20 cursor-not-allowed opacity-50'
                      }`}
                    >
                      Initialize Persona
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Persona (Portrait Upload) */}
          {currentStep === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="max-w-xl mx-auto w-full text-center"
            >
              {isProcessingIdentity ? (
                <div className="flex flex-col items-center justify-center p-8 glass rounded-[3rem] border-brand-primary/20 bg-black/40">
                  <div className="w-full aspect-[3/4] mb-8 relative">
                    <VirtualDisplay imageUrl={null} loading={true} />
                  </div>
                  <h3 className="text-3xl font-display font-bold text-brand-text mb-2 tracking-tight italic">Initializing Virtual Identity</h3>
                  <p className="text-brand-primary font-mono text-[10px] uppercase tracking-[0.4em] animate-pulse">Neural Pattern Synthesis in Progress...</p>
                  
                  <div className="mt-8 w-full max-w-xs h-1 bg-brand-surface rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 3.5, ease: "linear" }}
                      className="h-full bg-brand-primary shadow-[0_0_15px_#00f2ff]"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-24 h-24 glass rounded-3xl flex items-center justify-center mx-auto mb-10 shadow-2xl">
                    <Camera size={48} className="text-brand-primary" />
                  </div>
                  <h2 className="text-4xl font-display font-bold text-brand-text mb-6">Neural Base Upload</h2>
                  <p className="text-brand-text opacity-40 text-lg mb-12">
                    Upload a portrait to generate your adaptive virtual persona. <br/>
                    <span className="text-brand-primary text-sm font-mono mt-2 block">IDENTICAL FACE PRESERVATION ACTIVE</span>
                  </p>
                  
                  <div 
                    onClick={triggerUploadWithWarning}
                    className="group relative h-80 rounded-[3rem] border-2 border-dashed border-white/10 hover:border-brand-primary/50 hover:bg-brand-primary/5 transition-all flex flex-col items-center justify-center gap-6 cursor-pointer overflow-hidden p-4"
                  >
                    {baseImage ? (
                      <>
                        <img src={baseImage} className="w-full h-full object-cover rounded-[2.5rem]" alt="Profile" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-brand-primary/20 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-brand-dark font-bold font-display text-xl">
                          Change Portrait
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Upload className="text-white/40" size={32} />
                        </div>
                        <span className="text-white/40 font-mono text-xs uppercase tracking-[0.3em]">Drop Portrait Reference</span>
                      </>
                    )}
                  </div>

                  <button onClick={prevStep} className="mt-8 text-white/20 hover:text-white text-[10px] font-mono uppercase tracking-widest transition-colors cursor-pointer">Back to Atelier</button>
                  
                  <input 
                    type="file" 
                    ref={portraitInputRef} 
                    onChange={handleImageUpload} 
                    accept="image/*"
                    className="hidden" 
                  />
                </>
              )}
            </motion.div>
          )}

          {/* Step 4: Studio Dashboard (Final) */}
          {currentStep === 4 && (
            <motion.div 
              key="step6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-10"
            >
              {/* Top Section: Persona Showcase */}
              <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
                <div className="relative aspect-[3/4] lg:aspect-video w-full rounded-[3rem] overflow-hidden shadow-2xl">
                  <VirtualDisplay 
                    imageUrl={resultImage || baseImage} 
                    loading={loading} 
                  />
                  
                    {/* Action Overlays */}
                    <div className="absolute top-6 right-6 flex flex-col gap-3">
                      <button 
                        onClick={triggerUploadWithWarning}
                      className="w-12 h-12 glass rounded-full flex items-center justify-center text-white hover:bg-brand-primary hover:text-brand-dark transition-all duration-300 pointer-events-auto"
                    >
                      <Camera size={20} />
                    </button>
                    {resultImage && (
                      <button 
                        onClick={downloadImage}
                        className="w-12 h-12 bg-brand-primary rounded-full flex items-center justify-center text-brand-dark hover:scale-110 transition-transform shadow-[0_0_15px_#00f2ff] pointer-events-auto"
                      >
                        <Download size={20} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Variations display */}
                {variations.length > 1 && !loading && (
                  <div className="flex justify-center gap-4 p-4 glass rounded-[2rem] border-white/5 overflow-x-auto custom-scrollbar">
                    {variations.map((v, i) => (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                        onClick={() => setResultImage(v)}
                        className={`relative w-24 h-32 rounded-2xl overflow-hidden border-2 transition-all flex-shrink-0 ${
                          resultImage === v 
                          ? 'border-brand-primary shadow-[0_0_15px_rgba(0,242,255,0.4)]' 
                          : 'border-white/5 opacity-40 hover:opacity-100 hover:border-white/20'
                        }`}
                      >
                        <img src={v} className="w-full h-full object-cover" alt={`V${i+1}`} />
                        <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-sm py-1 text-[8px] font-mono text-white/50 text-center uppercase tracking-widest">
                          Variation {i + 1}
                        </div>
                        {resultImage === v && (
                          <div className="absolute top-2 right-2 w-3 h-3 bg-brand-primary rounded-full shadow-[0_0_8px_#00f2ff]" />
                        )}
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Section: Controls */}
              <div className="w-full flex flex-col gap-8">
                <div className="glass p-8 rounded-[3rem]">
                  <div className="flex items-center justify-between mb-10">
                    <div className="flex items-center gap-4">
                      <div className="w-1.5 h-6 bg-brand-primary rounded-full" />
                      <h2 className="font-display text-2xl font-bold tracking-tight text-brand-text uppercase italic">Studio Archive Controls</h2>
                    </div>
                    <span className="text-[10px] font-mono bg-brand-primary/10 text-brand-primary px-3 py-1.5 rounded-full border border-brand-primary/20 tracking-widest uppercase">Live Neural Session</span>
                  </div>

                  <SelectionPanel 
                    selectedGender={selectedGender}
                    onGenderChange={setSelectedGender}
                    selectedCategories={selectedCategories}
                    focusedCategory={focusedCategoryStudio}
                    onCategoryFocus={setFocusedCategoryStudio}
                    onCategoryToggle={toggleCategory}
                    selectedStyle={selectedStyles[focusedCategoryStudio] || 'Classic'}
                    onStyleChange={(s) => setSelectedStyles(prev => ({ ...prev, [focusedCategoryStudio]: s }))}
                    uploadedGems={uploadedGems}
                    onGarmentUpload={handleGarmentUpload}
                    presets={presets}
                    onPresetSelect={loadPreset}
                  />

                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-6 p-6 bg-red-500/5 border border-red-500/10 rounded-2xl flex flex-col gap-4"
                    >
                      <div className="flex items-center gap-3 text-red-500">
                        <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center">
                          <Info size={16} />
                        </div>
                        <p className="text-xs font-bold uppercase tracking-widest">Neural Link Disturbance</p>
                      </div>
                      <p className="text-white/60 text-xs leading-relaxed">
                        {error.includes('GENAI_QUOTA') 
                          ? "The generation nodes are currently at capacity due to high demand. Please wait 60 seconds for the neural pathways to clear."
                          : error}
                      </p>
                      {error.includes('GENAI_QUOTA') && (
                        <button 
                          onClick={handleTryOn}
                          className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] uppercase font-bold tracking-widest hover:bg-white/10 transition-all"
                        >
                          Retry Connection
                        </button>
                      )}
                    </motion.div>
                  )}

                  <div className="mt-12 flex flex-col gap-10">
                    {/* Neural Composition Panel */}
                    <div className="w-full flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Binary size={16} className="text-brand-primary" />
                          <label className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Neural Composition</label>
                        </div>
                        <span className="text-[9px] font-mono text-brand-primary/50 uppercase tracking-widest">{selectedCategories.length} ACTIVE LAYERS</span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedCategories.map(catId => {
                          const cat = categories.find(c => c.id === catId);
                          return (
                            <div key={catId} className="flex flex-col gap-2 p-4 rounded-2xl bg-white/5 border border-white/10 group hover:border-brand-primary/30 transition-all">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <ShieldCheck size={12} className="text-brand-primary" />
                                  <span className="text-[10px] font-mono text-white uppercase tracking-wider">{cat?.name}</span>
                                </div>
                                <div className="w-1.5 h-1.5 rounded-full bg-brand-primary/40" />
                              </div>
                              <input 
                                value={selectedStyles[catId] || ""}
                                onChange={(e) => {
                                  setSelectedStyles(prev => ({ ...prev, [catId]: e.target.value }));
                                }}
                                placeholder={`Describe ${cat?.name} style...`}
                                className="bg-transparent border-none text-[12px] text-white/50 focus:text-white focus:outline-none placeholder:text-white/20 font-mono italic"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Neural Presets Panel */}
                    <div className="w-full flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Bookmark size={16} className="text-brand-secondary" />
                          <label className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Neural Presets</label>
                        </div>
                        <button 
                          onClick={saveCurrentAsPreset}
                          className="flex items-center gap-2 text-[9px] font-mono text-brand-secondary hover:text-white transition-colors uppercase tracking-[0.1em]"
                        >
                          <Save size={12} />
                          Capture Current
                        </button>
                      </div>

                      {presets.length > 0 ? (
                        <div className="flex gap-3 overflow-x-auto pb-4 custom-scrollbar">
                          {presets.map((preset) => (
                            <button
                              key={preset.id}
                              onClick={() => loadPreset(preset)}
                              className="relative min-w-[140px] p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-brand-secondary/40 transition-all group flex flex-col gap-2"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-white truncate max-w-[80px]">{preset.name}</span>
                                <button 
                                  onClick={(e) => deletePreset(preset.id, e)}
                                  className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-red-500 transition-all shadow-lg"
                                >
                                  <Trash2 size={10} />
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {preset.config.categories.slice(0, 2).map(catId => (
                                  <span key={catId} className="text-[7px] font-mono uppercase bg-white/10 px-1.5 py-0.5 rounded text-white/50">{catId}</span>
                                ))}
                                {preset.config.categories.length > 2 && <span className="text-[7px] font-mono text-white/20">+{preset.config.categories.length - 2}</span>}
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 rounded-2xl border border-dashed border-white/5 flex flex-col items-center justify-center gap-2 opacity-50">
                          <Bookmark size={20} className="text-white/20" />
                          <span className="text-[10px] font-mono text-white/20 uppercase tracking-widest">No Presets Captured</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col md:flex-row items-center gap-6">
                      <div className="flex flex-col gap-2 w-full md:w-32">
                        <label className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em] px-1">Variations</label>
                        <div className="flex bg-white/5 rounded-xl border border-white/10 p-1">
                          {[1, 2, 3, 4].map(num => (
                            <button
                              key={num}
                              onClick={() => setVariationCount(num)}
                              className={`flex-1 py-2 text-[10px] font-mono rounded-lg transition-all ${
                                variationCount === num 
                                ? 'bg-brand-primary text-brand-dark font-bold' 
                                : 'text-white/40 hover:text-white'
                              }`}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 w-full md:w-48">
                        <div className="flex items-center justify-between px-1">
                          <label className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Neural Fidelity</label>
                          <span className="text-[8px] font-mono text-brand-primary uppercase font-bold">{quality}</span>
                        </div>
                        <div className="flex bg-white/5 rounded-xl border border-white/10 p-1">
                          {(['fast', 'balanced', 'studio'] as const).map(q => (
                            <button
                              key={q}
                              onClick={() => setQuality(q)}
                              className={`flex-1 py-2 text-[8px] font-mono rounded-lg transition-all uppercase tracking-tighter ${
                                quality === q 
                                ? 'bg-brand-secondary text-white font-bold shadow-[0_0_10px_rgba(112,0,255,0.4)]' 
                                : 'text-white/40 hover:text-white'
                              }`}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>

                    <div className="flex-1 w-full flex flex-col gap-2">
                      <button
                        onClick={handleTryOn}
                        disabled={loading || selectedCategories.length === 0}
                        className={`w-full py-6 rounded-2xl font-display font-black text-xl flex items-center justify-center gap-4 transition-all cursor-pointer uppercase tracking-widest ${
                          loading || selectedCategories.length === 0
                          ? 'bg-white/10 text-white/30 cursor-not-allowed' 
                          : 'bg-gradient-to-r from-brand-primary to-brand-secondary text-brand-dark hover:scale-[1.01] active:scale-[0.99] neo-glow'
                        }`}
                      >
                        {loading ? (
                          <Zap size={24} className="animate-spin" />
                        ) : (
                          <>
                            <Binary size={20} />
                            INITIALIZE {variationCount > 1 ? `VARIATIONS (${variationCount})` : 'SYNTHESIS'}
                          </>
                        )}
                      </button>
                      <div className="flex items-center justify-center gap-2 mt-1">
                        <ShieldCheck size={12} className="text-brand-primary animate-pulse" />
                        <span className="text-[8px] font-mono text-brand-primary/60 uppercase tracking-[0.2em]">Neural Identity Lock v3.1 Active</span>
                      </div>
                    </div>
                  </div>
                    
                    <div className="flex gap-4 w-full md:w-auto">
                      <div className="flex-1 md:w-48 glass p-4 rounded-2xl border-white/5">
                        <p className="text-[9px] font-mono text-brand-text opacity-30 mb-1 uppercase tracking-tighter">Current Archive</p>
                        <p className="text-[11px] text-brand-text font-bold truncate">
                          {selectedCategories.length > 0 
                            ? `${selectedStyles[selectedCategories[0]] || 'Standard'} ${selectedCategories[0]}` 
                            : 'Idle'}
                          {selectedCategories.length > 1 && <span className="text-brand-primary ml-1">(+{selectedCategories.length - 1})</span>}
                        </p>
                      </div>
                      <div className="flex-1 md:w-48 glass p-4 rounded-2xl border-white/5">
                        <p className="text-[9px] font-mono text-white/30 mb-1 uppercase tracking-tighter">Identity Hash</p>
                        <p className="text-[11px] text-white font-bold uppercase tracking-wider">{selectedGender} Node</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* History Section */}
                {history.length > 0 && (
                  <div className="glass p-8 rounded-[3rem]">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-1.5 h-6 bg-brand-secondary rounded-full" />
                        <h2 className="font-display text-2xl font-bold tracking-tight text-white uppercase italic">Neural Gallery</h2>
                        <span className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">{history.length} ITEMS STORED</span>
                      </div>
                      <History className="text-white/20" size={20} />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      <AnimatePresence>
                        {history.map((item) => (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="group relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer bg-white/5 border border-white/10"
                            onClick={() => setResultImage(item.url)}
                          >
                            <img 
                              src={item.url} 
                              alt="Generated" 
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[8px] font-mono text-white/50">{new Date(item.timestamp).toLocaleDateString()}</span>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteHistoryItem(item.id);
                                  }}
                                  className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all shadow-[0_0_10px_rgba(239,68,68,0.2)]"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-20 px-6 py-12 border-t border-white/5 flex flex-col items-center">
        <p className="text-white/20 text-[10px] font-mono uppercase tracking-[0.5em]">© 2026 PSSR NEURAL ATELIER • ALL RIGHTS RESERVED</p>
      </footer>
      {/* Neural Warning Modal */}
      <AnimatePresence>
        {showUploadWarning && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUploadWarning(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-xl bg-[#0a0a0a] border border-white/10 rounded-[3rem] p-10 overflow-hidden shadow-2xl flex flex-col gap-8"
            >
              <div className="absolute top-0 right-0 p-8">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/20">
                  <ShieldCheck size={24} />
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={20} className="text-brand-primary" />
                  <span className="text-[10px] font-mono text-brand-primary uppercase tracking-[0.4em] font-black">Identity Guard Protocol v2.4</span>
                </div>
                <h2 className="text-3xl font-display font-black text-white italic uppercase tracking-tight">Security & Ethical Warning</h2>
              </div>

              <div className="space-y-6 text-white/50 text-sm leading-relaxed font-light">
                <p>
                  By proceeding, you acknowledge that this system is engineered for <span className="text-white font-medium">Virtual Apparel Synthesis</span>—not unauthorized face modification.
                </p>

                <div className="p-6 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="mt-1 w-2 h-2 rounded-full bg-brand-primary shrink-0" />
                    <p className="text-xs italic">
                      <span className="text-white font-bold">IDENTITY LOCK:</span> Your face, bone structure, and unique facial markers will be preserved exactly. The AI will <span className="text-brand-primary">never</span> swap your head for that of a model.
                    </p>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="mt-1 w-2 h-2 rounded-full bg-red-400 shrink-0" />
                    <p className="text-xs italic">
                      <span className="text-white font-bold">ZERO TOLERANCE:</span> Uploading images of others for the purpose of deceptive face-swapping is strictly prohibited and violates quality-control standards.
                    </p>
                  </div>
                </div>

                <p className="text-[10px] font-mono uppercase tracking-widest text-center">Do you accept the Neural Identity Lock terms?</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 mt-4">
                <button 
                  onClick={() => setShowUploadWarning(false)}
                  className="flex-1 py-4 text-[10px] font-mono text-white/30 uppercase tracking-widest hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmUpload}
                  className="flex-[2] bg-white text-brand-dark py-4 rounded-2xl font-display font-bold text-lg hover:bg-brand-primary transition-all shadow-xl shadow-white/5 active:scale-[0.98]"
                >
                  ACCEPT & UPLOAD
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import React from 'react';
import { 
  Shirt, 
  Trash2, 
  Trash2 as Trousers, 
  Link as Belt, 
  XSquare as Tie, 
  Footprints as Shoes, 
  Pocket as TShirt,
  User,
  Users,
  Binary,
  Upload,
  ShieldCheck,
  X,
  Bookmark
} from 'lucide-react';

export const categories = [
  { 
    id: 'shirt', 
    name: 'Shirt', 
    icon: Shirt, 
    styles: ['Linen', 'Denim', 'Formal', 'Floral'],
    image: 'https://picsum.photos/seed/fashion-shirt-tex/800/800'
  },
  { 
    id: 'pant', 
    name: 'Pant', 
    icon: Trousers, 
    styles: ['Jeans', 'Chinos', 'Joggers', 'Slacks'],
    image: 'https://picsum.photos/seed/fashion-pant-tex/800/800'
  },
  { 
    id: 'belt', 
    name: 'Belt', 
    icon: Belt, 
    styles: ['Leather', 'Woven', 'Classic Black', 'Brown'],
    image: 'https://picsum.photos/seed/fashion-belt-tex/800/800'
  },
  { 
    id: 'tie', 
    name: 'Tie', 
    icon: Tie, 
    styles: ['Silk', 'Bowtie', 'Skinny', 'Patterned'],
    image: 'https://picsum.photos/seed/fashion-tie-tex/800/800'
  },
  { 
    id: 'shoes', 
    name: 'Shoes', 
    icon: Shoes, 
    styles: ['Sneakers', 'Oxford', 'Loafers', 'Boots'],
    image: 'https://picsum.photos/seed/fashion-shoes-tex/800/800'
  },
  { 
    id: 'tshirt', 
    name: 'T-Shirt', 
    icon: TShirt, 
    styles: ['Oversized', 'Crew Neck', 'V-Neck', 'Graphic'],
    image: 'https://picsum.photos/seed/fashion-tshirt-tex/800/800'
  },
];

export const genders = [
  { 
    id: 'male', 
    name: 'Masculine', 
    icon: User,
    image: 'https://picsum.photos/seed/fashion-male/800/1200',
    description: 'Sharp tailoring and architectural silhouettes'
  },
  { 
    id: 'female', 
    name: 'Feminine', 
    icon: Users,
    image: 'https://picsum.photos/seed/fashion-female/800/1200',
    description: 'Fluid drapes and avant-garde elegance'
  },
];

interface SelectorProps {
  selectedGender: string;
  onGenderChange: (id: string) => void;
  selectedCategories: string[];
  focusedCategory: string;
  onCategoryFocus: (id: string) => void;
  onCategoryToggle: (id: string) => void;
  selectedStyle: string;
  onStyleChange: (style: string) => void;
  uploadedGems: Record<string, string | null>;
  onGarmentUpload: (category: string, base64: string | null) => void;
  presets?: any[];
  onPresetSelect?: (preset: any) => void;
}

export const SelectionPanel: React.FC<SelectorProps> = ({
  selectedGender, onGenderChange,
  selectedCategories, focusedCategory, 
  onCategoryFocus, onCategoryToggle,
  selectedStyle, onStyleChange,
  uploadedGems, onGarmentUpload,
  presets = [], onPresetSelect
}) => {
  const currentCategory = categories.find(c => c.id === focusedCategory);
  const garmentInputRef = React.useRef<HTMLInputElement>(null);

  const handleGarmentFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onGarmentUpload(focusedCategory, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
      {/* Identity & Style */}
      <div className="flex flex-col gap-8">
        {/* Gender Selection */}
        <section>
          <h3 className="text-[10px] font-mono uppercase tracking-[0.3em] text-brand-text opacity-40 mb-5 px-1 border-l-2 border-brand-primary pl-4">Neural Identity</h3>
          <div className="grid grid-cols-2 gap-3">
            {genders.map((g) => (
              <button
                key={g.id}
                onClick={() => onGenderChange(g.id)}
                className={`p-4 rounded-xl flex flex-col items-center gap-2 transition-all border cursor-pointer ${
                  selectedGender === g.id 
                  ? 'bg-brand-primary/10 border-brand-primary text-brand-primary shadow-[0_0_15px_rgba(0,242,255,0.2)]' 
                  : 'bg-brand-surface border-brand-border text-brand-text opacity-60 hover:opacity-100'
                }`}
              >
                <g.icon size={20} />
                <span className="text-[10px] font-bold uppercase tracking-wider">{g.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Style Selection - Moved here for balance */}
        <section className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          <h3 className="text-[10px] font-mono uppercase tracking-[0.3em] text-brand-text opacity-40 mb-5 px-1 border-l-2 border-brand-secondary pl-4">{focusedCategory} Texture</h3>
          <div className="flex flex-wrap gap-2">
            {currentCategory?.styles.map((style) => (
              <button
                key={style}
                onClick={() => onStyleChange(style)}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
                  selectedStyle === style 
                  ? 'bg-brand-text text-brand-dark border-brand-text shadow-[0_4px_10px_rgba(var(--brand-text-rgb),0.2)]' 
                  : 'bg-transparent border-brand-border text-brand-text opacity-40 hover:opacity-100 hover:border-brand-text/30'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Category Selection */}
      <section>
        <h3 className="text-[10px] font-mono uppercase tracking-[0.3em] text-brand-text opacity-40 mb-5 px-1 border-l-2 border-brand-primary pl-4">Neural Collection</h3>
        <div className="grid grid-cols-3 gap-2">
          {categories.map((c) => {
            const isSelected = selectedCategories.includes(c.id);
            const isFocused = focusedCategory === c.id;
            return (
              <div key={c.id} className="relative">
                <button
                  onClick={() => {
                    onCategoryFocus(c.id);
                    // If not selected, toggle it on when clicking/focusing
                    if (!isSelected) onCategoryToggle(c.id);
                  }}
                  className={`relative w-full aspect-square rounded-xl overflow-hidden transition-all duration-300 border-2 cursor-pointer group ${
                    isFocused ? 'border-brand-primary ring-2 ring-brand-primary/20 scale-[1.02]' : isSelected ? 'border-brand-primary/30' : 'border-brand-border hover:border-brand-text/20'
                  }`}
                >
                  <img 
                    src={uploadedGems[c.id] || c.image} 
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
                      isSelected ? 'opacity-100' : 'opacity-40 group-hover:opacity-80'
                    }`}
                    alt={c.name}
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-brand-dark/10 group-hover:bg-transparent transition-colors" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 z-10">
                    <div className={`w-8 h-8 rounded-[0.6rem] flex items-center justify-center transition-all duration-300 ${
                      isSelected ? 'bg-brand-primary text-brand-dark' : 'bg-brand-primary/80 text-brand-dark backdrop-blur-sm group-hover:scale-110'
                    }`}>
                      <c.icon size={16} strokeWidth={2.5} />
                    </div>
                    <span className={`text-[7px] font-black tracking-[0.2em] uppercase transition-all duration-300 text-brand-text drop-shadow-md`}>
                      {c.name}
                    </span>
                  </div>
                </button>
                
                {(isSelected || uploadedGems[c.id]) && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onCategoryToggle(c.id);
                    }}
                    className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border-2 border-brand-dark flex items-center justify-center z-20 transition-all duration-300 hover:scale-110 hover:rotate-90 group/remove ${
                      uploadedGems[c.id] ? 'bg-brand-primary shadow-[0_0_8px_#00f2ff]' : 'bg-brand-secondary shadow-[0_0_8px_#7000ff]'
                    }`}
                    title={`Deselect ${c.name}`}
                  >
                    <X size={10} strokeWidth={4} className="text-brand-dark" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Garment Specific Upload */}
      <section className="p-6 border border-brand-border bg-brand-surface rounded-3xl self-start">
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col">
            <h3 className="text-[10px] font-mono uppercase tracking-[0.3em] text-brand-text opacity-50 mb-1">Archive Entry</h3>
            <p className="text-xs font-bold text-brand-primary uppercase tracking-widest">{focusedCategory}</p>
          </div>
          {uploadedGems[focusedCategory] && (
            <button 
              onClick={() => onGarmentUpload(focusedCategory, null)}
              className="w-8 h-8 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
        
        {uploadedGems[focusedCategory] ? (
          <div className="relative group">
            <img 
              src={uploadedGems[focusedCategory]!} 
              className="w-full aspect-video object-cover rounded-xl border border-brand-primary/30 transition-transform duration-500 group-hover:scale-[1.02]" 
              alt="Garment preview"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex flex-col justify-end">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-brand-primary flex items-center justify-center">
                  <ShieldCheck size={10} className="text-brand-dark" />
                </div>
                <p className="text-[10px] text-brand-primary font-mono uppercase tracking-[0.2em] font-black">Neural Link Verified</p>
              </div>
            </div>
          </div>
        ) : (
          <button 
            onClick={() => garmentInputRef.current?.click()}
            className="w-full aspect-video border-2 border-dashed border-brand-border rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-brand-primary/40 hover:bg-brand-surface transition-all cursor-pointer group"
          >
            <div className="w-12 h-12 bg-brand-surface rounded-full flex items-center justify-center group-hover:scale-110 transition-transform bg-brand-primary/10">
              <Upload size={24} className="text-brand-primary/60" />
            </div>
            <div className="text-center px-4">
              <span className="text-[10px] font-mono text-brand-text opacity-30 uppercase tracking-[0.2em] block mb-1">Neural Archive</span>
              <span className="text-[9px] text-brand-text opacity-50 uppercase font-black">Upload custom {focusedCategory}</span>
            </div>
          </button>
        )}
        <input 
          type="file" 
          ref={garmentInputRef} 
          onChange={handleGarmentFile} 
          className="hidden" 
          accept="image/*" 
        />
        
        <div className="mt-8 pt-8 border-t border-brand-border">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
            <p className="text-[9px] font-mono text-brand-text opacity-20 uppercase tracking-widest leading-loose">
              Neural fabric synthesis engine <br/> active and ready for input
            </p>
          </div>
        </div>
      </section>

      {/* Neural Presets Quick Link */}
      {presets.length > 0 && onPresetSelect && (
        <div className="lg:col-span-3 mt-10 p-6 glass rounded-3xl border-brand-secondary/20">
          <div className="flex items-center gap-3 mb-4">
            <Bookmark size={16} className="text-brand-secondary" />
            <h3 className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/40">Neural Presets</h3>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
            {presets.map((preset) => (
              <button
                key={preset.id}
                onClick={() => onPresetSelect(preset)}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-brand-secondary/40 transition-all flex flex-col gap-1 min-w-[120px]"
              >
                <span className="text-[10px] font-bold text-white truncate w-full text-left">{preset.name}</span>
                <div className="flex gap-1">
                  {preset.config.categories.slice(0, 3).map(catId => (
                    <div key={catId} className="w-1.5 h-1.5 rounded-full bg-brand-primary/40" />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

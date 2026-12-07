import { useState, useMemo } from "react";
import {
  MagnifyingGlass,
  Video,
  MusicNote,
  TextB,
  Palette,
  Lightning,
  CaretRight,
} from "@phosphor-icons/react";
import { Button } from "./ui";

type AssetCategory = "effects" | "transitions" | "text" | "audio" | "color" | "templates";

interface CreativeAsset {
  id: string;
  name: string;
  category: AssetCategory;
  subcategory: string;
  description: string;
  previewUrl?: string;
  tags: string[];
  aspectRatios?: string[];
}

const CREATIVE_ASSETS: CreativeAsset[] = [
  {
    id: "e1",
    name: "Cinematic Look",
    category: "effects",
    subcategory: "Film",
    description: "Warm cinematic color grading with film grain",
    tags: ["cinematic", "film", "color"],
  },
  {
    id: "e2",
    name: "Film Grain",
    category: "effects",
    subcategory: "Film",
    description: "Natural film grain overlay with adjustable intensity",
    tags: ["grain", "film", "texture"],
  },
  {
    id: "e3",
    name: "Glitch",
    category: "effects",
    subcategory: "Distortion",
    description: "Digital glitch effect with RGB split",
    tags: ["glitch", "digital", "distortion"],
  },
  {
    id: "e4",
    name: "Motion Blur",
    category: "effects",
    subcategory: "Blur",
    description: "Directional motion blur for dynamic shots",
    tags: ["blur", "motion", "speed"],
  },
  {
    id: "e5",
    name: "Light Leaks",
    category: "effects",
    subcategory: "Film",
    description: "Anamorphic lens light leak overlays",
    tags: ["lens", "light", "anamorphic"],
  },
  {
    id: "e6",
    name: "VHS Retro",
    category: "effects",
    subcategory: "Retro",
    description: "VHS tape distortion and tracking effects",
    tags: ["vhs", "retro", "tape"],
  },
  {
    id: "e7",
    name: "RGB Split",
    category: "effects",
    subcategory: "Distortion",
    description: "Chromatic aberration RGB channel separation",
    tags: ["rgb", "split", "chromatic"],
  },
  {
    id: "t1",
    name: "Smooth Zoom",
    category: "transitions",
    subcategory: "Zoom",
    description: "Smooth in/out zoom transition",
    tags: ["zoom", "smooth", "dynamic"],
  },
  {
    id: "t2",
    name: "Whip Pan",
    category: "transitions",
    subcategory: "Motion",
    description: "Fast horizontal whip pan transition",
    tags: ["whip", "pan", "fast"],
  },
  {
    id: "t3",
    name: "Swipe",
    category: "transitions",
    subcategory: "Slide",
    description: "Directional swipe transition",
    tags: ["swipe", "slide", "directional"],
  },
  {
    id: "t4",
    name: "Cross Dissolve",
    category: "transitions",
    subcategory: "Dissolve",
    description: "Classic smooth cross dissolve",
    tags: ["dissolve", "fade", "classic"],
  },
  {
    id: "t5",
    name: "Glitch Transition",
    category: "transitions",
    subcategory: "Digital",
    description: "Glitch effect transition between clips",
    tags: ["glitch", "digital", "distortion"],
  },
  {
    id: "txt1",
    name: "Animated Title",
    category: "text",
    subcategory: "Titles",
    description: "Floating animated title with entrance animation",
    tags: ["title", "animated", "intro"],
  },
  {
    id: "txt2",
    name: "Kinetic Typography",
    category: "text",
    subcategory: "Typography",
    description: "Dynamic word-by-word kinetic text animation",
    tags: ["kinetic", "typography", "animated"],
  },
  {
    id: "txt3",
    name: "Caption Style",
    category: "text",
    subcategory: "Captions",
    description: "Bold social media caption style",
    tags: ["caption", "subtitle", "social"],
  },
  {
    id: "txt4",
    name: "Lower Third",
    category: "text",
    subcategory: "Titles",
    description: "Professional lower third title",
    tags: ["lower third", "title", "broadcast"],
  },
  {
    id: "a1",
    name: "Audio Fade",
    category: "audio",
    subcategory: "Fades",
    description: "Smooth audio in/out fades",
    tags: ["fade", "audio", "transition"],
  },
  {
    id: "a2",
    name: "Beat Sync",
    category: "audio",
    subcategory: "Rhythm",
    description: "Automatically sync cuts to music beats",
    tags: ["beat", "sync", "music"],
  },
  {
    id: "a3",
    name: "Audio Ducking",
    category: "audio",
    subcategory: "Mixing",
    description: "Automatically lower music during speech",
    tags: ["ducking", "voice", "mix"],
  },
  {
    id: "c1",
    name: "Cinematic LUT",
    category: "color",
    subcategory: "LUTs",
    description: "Professional cinematic color lookup table",
    tags: ["lut", "color", "cinematic"],
  },
  {
    id: "c2",
    name: "Exposure",
    category: "color",
    subcategory: "Adjustments",
    description: "Exposure and contrast adjustment",
    tags: ["exposure", "contrast", "brightness"],
  },
  {
    id: "c3",
    name: "Vignette",
    category: "color",
    subcategory: "Styling",
    description: "Natural vignette effect",
    tags: ["vignette", "frame", "focus"],
  },
  {
    id: "tmpl1",
    name: "Instagram Reel",
    category: "templates",
    subcategory: "Social",
    description: "9:16 vertical reel template with caption area",
    tags: ["reel", "instagram", "vertical"],
    aspectRatios: ["9:16"],
  },
  {
    id: "tmpl2",
    name: "Product Ad",
    category: "templates",
    subcategory: "Marketing",
    description: "Product advertisement with hook and CTA",
    tags: ["ad", "product", "promo"],
    aspectRatios: ["9:16", "16:9"],
  },
  {
    id: "tmpl3",
    name: "Cinematic Montage",
    category: "templates",
    subcategory: "Creative",
    description: "Beat-synced cinematic montage",
    tags: ["montage", "cinematic", "travel"],
    aspectRatios: ["16:9"],
  },
];

const CATEGORY_ICONS: Record<AssetCategory, any> = {
  effects: Lightning,
  transitions: CaretRight,
  text: TextB,
  audio: MusicNote,
  color: Palette,
  templates: Video,
};

const CATEGORY_LABELS: Record<AssetCategory, string> = {
  effects: "Video Effects",
  transitions: "Transitions",
  text: "Text & Titles",
  audio: "Audio",
  color: "Color & Image",
  templates: "Templates",
};

export function CreativeAssetLibrary({
  onApplyAsset,
}: {
  onApplyAsset?: (asset: CreativeAsset) => void;
}) {
  const [activeCategory, setActiveCategory] = useState<AssetCategory>("effects");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<CreativeAsset | null>(null);

  const filteredAssets = useMemo(() => {
    return CREATIVE_ASSETS.filter((asset) => {
      if (asset.category !== activeCategory) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.description.toLowerCase().includes(q) ||
        asset.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden">
      <div className="p-4 border-b border-neutral-800">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium">Creative Asset Library</h3>
          <div className="relative">
            <MagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assets..."
              className="pl-9 pr-3 py-1.5 text-sm bg-neutral-800 border border-neutral-700 rounded-lg text-white placeholder:text-fg-3 focus:outline-none focus:border-studio-accent w-48"
            />
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {(Object.keys(CATEGORY_LABELS) as AssetCategory[]).map((category) => {
            const Icon = CATEGORY_ICONS[category];
            return (
              <button
                key={category}
                onClick={() => {
                  setActiveCategory(category);
                  setSelectedAsset(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${activeCategory === category ? "bg-studio-accent/20 text-studio-accent" : "bg-neutral-800 text-fg-3 hover:text-fg-2"}`}
              >
                <Icon size={14} />
                {CATEGORY_LABELS[category]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_240px]">
        <div className="p-3 max-h-80 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                onClick={() => setSelectedAsset(asset)}
                className={`p-3 rounded-lg text-left transition-colors ${selectedAsset?.id === asset.id ? "bg-studio-accent/10 border border-studio-accent/30" : "bg-neutral-800/50 hover:bg-neutral-800 border border-transparent"}`}
              >
                <div className="aspect-video bg-neutral-700 rounded-lg mb-2 flex items-center justify-center">
                  <Video size={20} className="text-fg-3" />
                </div>
                <p className="text-xs font-medium truncate">{asset.name}</p>
                <p className="text-[10px] text-fg-3">{asset.subcategory}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="border-l border-neutral-800 p-4">
          {selectedAsset ? (
            <div>
              <h4 className="font-medium text-sm mb-1">{selectedAsset.name}</h4>
              <p className="text-xs text-fg-3 mb-3">{selectedAsset.description}</p>
              <div className="flex flex-wrap gap-1 mb-4">
                {selectedAsset.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 bg-neutral-800 rounded text-[10px] text-fg-3"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <Button
                size="sm"
                className="w-full gap-2"
                onClick={() => onApplyAsset?.(selectedAsset)}
              >
                <CaretRight size={14} /> Apply to Clip
              </Button>
            </div>
          ) : (
            <div className="text-center py-8 text-fg-3">
              <Video size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-xs">Select an asset to preview</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

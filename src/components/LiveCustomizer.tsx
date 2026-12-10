import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Building2,
  Check,
  CheckCircle2,
  Droplets,
  Flame,
  Focus,
  Hand,
  Image as ImageIcon,
  Italic,
  Layers,
  Minus,
  Move,
  Palette,
  Plus,
  RefreshCw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from "lucide-react";
import type { fabric } from "fabric";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import type { BrandingMethodId } from "@/lib/branding";
import type { MaterialId, Plate } from "@/lib/catalog";

// ─── TYPES & CONFIG ──────────────────────────────────────────────────────────

export interface CustomizerTextElement {
  text: string;
  font: string;
  size: number;
  color: string;
  x: number;
  y: number;
  bold: boolean;
  italic: boolean;
}

export interface CustomizationFulfillmentPayload {
  product_name: string;
  customization_type: string;
  branding_method_id: BrandingMethodId;
  text_elements: CustomizerTextElement[];
  has_logo: boolean;
  bulk_names: string[];
  preview_url: string | null;
}

export interface CustomizationSavedDetail {
  imageUrl: string | null;
  text: string;
  lines: [string, string, string];
  quantity: number;
  brandingMethodId: BrandingMethodId;
  fulfillmentPayload: CustomizationFulfillmentPayload;
}

interface LiveCustomizerProps {
  baseImage: string;
  baseImages?: string[];
  activeBaseIndex?: number;
  onSelectBaseIndex?: (index: number) => void;
  onClose?: () => void;
  mode?: "modal" | "embedded";
  productName?: string;
  materialType?: MaterialId | "default";
  defaultPlate?: Plate;
  initialLines?: string[];
  initialMethod?: string;
  initialBulkNames?: string[];
  primaryLabel?: string;
  defaultTab?: "specs" | "text" | "logo" | "method" | "align" | "bulk";
  specsTabContent?: React.ReactNode;
  onChangePiece?: () => void;
  headerRight?: React.ReactNode;
  inspectorFooter?: React.ReactNode;
  onBulkNamesChange?: (names: string[]) => void;
  onSaved?: (detail: CustomizationSavedDetail) => void;
}

const GOOGLE_FONTS_LINK =
  "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Cinzel:wght@600;800&family=Dancing+Script:wght@600;700&family=Inter:wght@400;600;800&family=Montserrat:wght@500;700;900&family=Oswald:wght@500;700&family=Playfair+Display:ital,wght@0,600;0,800;1,600&display=swap";

const FONTS = [
  { label: "Classic Serif", value: "'Playfair Display', serif", preview: "Elegance" },
  { label: "Modern Sans", value: "'Inter', sans-serif", preview: "Clean" },
  { label: "Luxury Roman", value: "'Cinzel', serif", preview: "CEREMONY" },
  { label: "Dancing Script", value: "'Dancing Script', cursive", preview: "Signature" },
  { label: "Bold Impact", value: "'Oswald', sans-serif", preview: "HONOUR" },
  { label: "Geometric", value: "'Montserrat', sans-serif", preview: "Modern" },
  { label: "Handwritten", value: "'Caveat', cursive", preview: "Personal" },
];

const COLOR_SWATCHES = [
  { name: "Obsidian Ink", value: "#1B0D0F", border: "border-black/25" },
  { name: "Pure Frost White", value: "#FFFFFF", border: "border-zinc-300" },
  { name: "Brushed Brass Gold", value: "#C79A32", border: "border-amber-400/50" },
  { name: "TouchAwards Burgundy", value: "#712125", border: "border-[#712125]/60" },
  { name: "Slate Silver", value: "#71717A", border: "border-zinc-400" },
  { name: "Deep Navy", value: "#1E3A8A", border: "border-blue-900" },
  { name: "Forest Green", value: "#14532D", border: "border-green-900" },
  { name: "Warm Bronze", value: "#92400E", border: "border-amber-700" },
];

const BRANDING_METHODS: {
  id: string;
  brandingMethodId: BrandingMethodId;
  label: string;
  tag: string;
  swatch: string;
  Icon: LucideIcon;
}[] = [
  {
    id: "laser",
    brandingMethodId: "laser-etch",
    label: "Laser Engraved",
    tag: "Clear Frost",
    swatch: "#E2E8F0",
    Icon: Zap,
  },
  {
    id: "gold_foil",
    brandingMethodId: "laser-mark",
    label: "Gold Foil Stamp",
    tag: "Metallic Brass",
    swatch: "#C79A32",
    Icon: Sparkles,
  },
  {
    id: "full_color",
    brandingMethodId: "uv-print",
    label: "Full Color UV",
    tag: "Crisp Colour",
    swatch: "#712125",
    Icon: Palette,
  },
  {
    id: "sandblast",
    brandingMethodId: "sandblast",
    label: "Sandblasted Frost",
    tag: "Deep Etch",
    swatch: "#CBD5E1",
    Icon: Droplets,
  },
  {
    id: "co2_laser",
    brandingMethodId: "co2-laser",
    label: "CO₂ Hardwood Burn",
    tag: "Tonal Burn",
    swatch: "#5C3A21",
    Icon: Flame,
  },
];

const QUICK_TEXT_TEMPLATES = [
  "Winner 2026",
  "Top Achiever",
  "With Gratitude",
  "First Place",
  "Long Service",
];

const CANVAS_ASPECT: Record<string, string> = {
  crystal: "aspect-square md:aspect-4/3",
  glass: "aspect-square md:aspect-4/3",
  acrylic: "aspect-square md:aspect-4/3",
  wood: "aspect-square md:aspect-4/3",
  metal: "aspect-square md:aspect-4/3",
  marble: "aspect-square md:aspect-4/3",
  mixed: "aspect-square md:aspect-4/3",
  default: "aspect-square md:aspect-4/3",
};

function resolveInitialMethod(
  initialMethod: string | undefined,
  materialType: MaterialId | "default",
): string {
  if (initialMethod) {
    const matched = BRANDING_METHODS.find(
      (m) => m.id === initialMethod || m.brandingMethodId === initialMethod,
    );
    if (matched) return matched.id;
  }
  if (materialType === "wood") return "co2_laser";
  if (materialType === "metal") return "gold_foil";
  return "laser";
}

function parsePct(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : fallback;
}

function getZoneRect(
  preset: "center" | "wide" | "plate" | "full",
  w: number,
  h: number,
  plate?: Plate,
) {
  if (preset === "wide") {
    return {
      width: w * 0.86,
      height: h * 0.52,
      left: w / 2,
      top: h / 2,
      label: "WIDE STAGE ZONE",
    };
  }
  if (preset === "center") {
    return {
      width: Math.min(w * 0.58, 280),
      height: Math.min(h * 0.58, 280),
      left: w / 2,
      top: h / 2,
      label: "CENTER FACE ZONE",
    };
  }
  if (preset === "full") {
    return {
      width: w * 0.92,
      height: h * 0.9,
      left: w / 2,
      top: h / 2,
      label: "FULL CANVAS ZONE",
    };
  }
  if (plate) {
    const widthPct = Math.max(22, Math.min(92, parsePct(plate.width, 48))) / 100;
    const heightPct = Math.max(16, Math.min(82, parsePct(plate.height, 24))) / 100;
    const leftPct = parsePct(plate.left, 26) / 100;
    const topPct = parsePct(plate.top, 66) / 100;
    const zoneW = Math.max(64, w * widthPct);
    const zoneH = Math.max(44, h * heightPct);
    const centerLeft = Math.min(
      w - zoneW / 2 - 4,
      Math.max(zoneW / 2 + 4, w * leftPct + zoneW / 2),
    );
    const centerTop = Math.min(h - zoneH / 2 - 4, Math.max(zoneH / 2 + 4, h * topPct + zoneH / 2));
    return {
      width: zoneW,
      height: zoneH,
      left: centerLeft,
      top: centerTop,
      label: "CALIBRATED PLATE ZONE",
    };
  }
  return {
    width: w * 0.64,
    height: h * 0.26,
    left: w / 2,
    top: h * 0.72,
    label: "LOWER PLATE PRINT ZONE",
  };
}

export default function LiveCustomizer({
  baseImage,
  baseImages,
  activeBaseIndex = 0,
  onSelectBaseIndex,
  onClose,
  mode = "modal",
  productName = "Custom Award",
  materialType = "crystal",
  defaultPlate,
  initialLines,
  initialMethod,
  initialBulkNames,
  primaryLabel,
  defaultTab,
  specsTabContent,
  onChangePiece,
  headerRight,
  inspectorFooter,
  onBulkNamesChange,
  onSaved,
}: LiveCustomizerProps) {
  const starterLabel = initialLines?.find((l) => l.trim().length > 0)?.trim() || "Recipient Name";
  const starterLabelRef = useRef(starterLabel);
  starterLabelRef.current = starterLabel;
  const starterInk = defaultPlate?.ink === "paper" ? "#FFFFFF" : "#1B0D0F";
  const starterInkRef = useRef(starterInk);
  starterInkRef.current = starterInk;
  const defaultPlateRef = useRef(defaultPlate);
  defaultPlateRef.current = defaultPlate;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabricModRef = useRef<typeof fabric | null>(null);
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [mounted, setMounted] = useState(false);
  const [safeZone, setSafeZone] = useState<fabric.Rect | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [adjustingGuide, setAdjustingGuide] = useState(false);
  const [guidePreset, setGuidePreset] = useState<"center" | "wide" | "plate" | "full" | "custom">(
    "plate",
  );
  const guidePresetRef = useRef<"center" | "wide" | "plate" | "full" | "custom">("plate");
  guidePresetRef.current = guidePreset;

  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [activeTab, setActiveTab] = useState<
    "specs" | "text" | "logo" | "method" | "align" | "bulk"
  >(defaultTab ?? (specsTabContent ? "specs" : "text"));
  const [, setLayerRevision] = useState(0);

  const [textInput, setTextInput] = useState(starterLabel);
  const [selectedFont, setSelectedFont] = useState(FONTS[0].value);
  const [fontSize, setFontSize] = useState(24);
  const [textColor, setTextColor] = useState(starterInk);
  const [isBold, setIsBold] = useState(true);
  const [isItalic, setIsItalic] = useState(false);
  const [textAlign, setTextAlign] = useState<"left" | "center" | "right">("center");

  const [brandingMethod, setBrandingMethod] = useState(() =>
    resolveInitialMethod(initialMethod, materialType),
  );
  const [preserveLogoColor, setPreserveLogoColor] = useState(false);
  const [logoScalePct, setLogoScalePct] = useState(100);
  const logoBaseWidthRef = useRef<number>(150);

  // Interactive Stage Zoom, Pan & Base Angle Orientation
  const [zoomPct, setZoomPct] = useState(100);
  const [panMode, setPanMode] = useState(false);
  const panModeRef = useRef(false);
  panModeRef.current = panMode;
  const [baseAngle, setBaseAngle] = useState<0 | 90 | 180 | 270>(0);
  const baseAngleRef = useRef<0 | 90 | 180 | 270>(0);
  baseAngleRef.current = baseAngle;

  const [bulkNames, setBulkNames] = useState(() => (initialBulkNames ?? []).join("\n"));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEscapeKey(() => onClose?.(), mode === "modal");

  useEffect(() => {
    setBrandingMethod(resolveInitialMethod(initialMethod, materialType));
  }, [initialMethod, materialType]);

  useEffect(() => {
    setMounted(true);
    if (!document.getElementById("touchawards-customizer-fonts")) {
      const link = document.createElement("link");
      link.id = "touchawards-customizer-fonts";
      link.href = GOOGLE_FONTS_LINK;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
  }, []);

  // ─── INITIALIZE FABRIC CANVAS (ONCE ON MOUNT) ──────────────────────────────
  useEffect(() => {
    if (!mounted || !canvasRef.current || !containerRef.current) return;

    let canvasInstance: fabric.Canvas | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let disposed = false;

    void import("fabric").then(({ fabric: fabricLib }) => {
      if (disposed || !canvasRef.current || !containerRef.current) return;
      fabricModRef.current = fabricLib;

      const w = containerRef.current.clientWidth || 360;
      const h = containerRef.current.clientHeight || 320;

      const c = new fabricLib.Canvas(canvasRef.current, {
        width: w,
        height: h,
        preserveObjectStacking: true,
        selection: true,
        backgroundColor: "#FBF7EF",
      });
      canvasInstance = c;

      const zone = getZoneRect("plate", w, h, defaultPlateRef.current);

      const sz = new fabricLib.Rect({
        left: zone.left,
        top: zone.top,
        originX: "center",
        originY: "center",
        width: zone.width,
        height: zone.height,
        fill: "rgba(199, 154, 50, 0.08)",
        stroke: "#C79A32",
        strokeWidth: 2,
        strokeDashArray: [6, 4],
        selectable: false,
        evented: false,
        name: "safeZone",
      });
      c.add(sz);
      setSafeZone(sz);

      const szLabel = new fabricLib.Text(zone.label, {
        left: zone.left - zone.width / 2 + 4,
        top: Math.max(4, zone.top - zone.height / 2 - 16),
        fontSize: 10,
        fontWeight: "700",
        fill: "#712125",
        fontFamily: "'Inter', sans-serif",
        selectable: false,
        evented: false,
        name: "safeZoneLabel",
        opacity: 0.9,
      });
      c.add(szLabel);

      const starterSize = Math.max(15, Math.min(24, Math.round(w * 0.048)));
      const starterText = new fabricLib.IText(starterLabelRef.current, {
        left: zone.left,
        top: zone.top,
        originX: "center",
        originY: "center",
        fontFamily: FONTS[0].value,
        fontSize: starterSize,
        fontWeight: "bold",
        fill: starterInkRef.current,
        transparentCorners: false,
        cornerColor: "#712125",
        cornerSize: 14,
        cornerStyle: "circle",
        borderColor: "#712125",
        borderScaleFactor: 2,
      });
      c.add(starterText);
      c.setActiveObject(starterText);
      setSelectedObject(starterText);
      setFontSize(starterSize);
      setLayerRevision((r) => r + 1);
      c.renderAll();

      c.on("object:moving", (e) => {
        const obj = e.target;
        if (!obj || obj.name === "safeZone" || obj.name === "safeZoneLabel") return;
        obj.setCoords();
        const ob = obj.getBoundingRect();
        const sb = sz.getBoundingRect();
        if (ob.left < sb.left) obj.left = (obj.left ?? 0) + (sb.left - ob.left);
        if (ob.top < sb.top) obj.top = (obj.top ?? 0) + (sb.top - ob.top);
        obj.setCoords();
        const ub = obj.getBoundingRect();
        if (ub.left + ub.width > sb.left + sb.width) {
          obj.left = (obj.left ?? 0) - (ub.left + ub.width - (sb.left + sb.width));
        }
        if (ub.top + ub.height > sb.top + sb.height) {
          obj.top = (obj.top ?? 0) - (ub.top + ub.height - (sb.top + sb.height));
        }
      });

      const syncSelection = (obj: fabric.Object | null) => {
        setSelectedObject(obj);
        if (!obj) return;
        if (obj.type === "i-text" || obj.type === "text") {
          const t = obj as fabric.IText;
          setTextInput(t.text || "");
          setSelectedFont(t.fontFamily || FONTS[0].value);
          setFontSize(Math.round(t.fontSize || 26));
          setTextColor((t.fill as string) || "#1B0D0F");
          setIsBold(t.fontWeight === "bold" || t.fontWeight === "700" || t.fontWeight === "800");
          setIsItalic(t.fontStyle === "italic");
          setTextAlign((t.textAlign as "left" | "center" | "right") || "center");
          setActiveTab("text");
        } else if (obj.type === "image" || obj.type === "group") {
          const currentW = obj.getScaledWidth();
          const baseW = logoBaseWidthRef.current || currentW || 150;
          setLogoScalePct(Math.max(20, Math.min(150, Math.round((currentW / baseW) * 100))));
          setActiveTab("logo");
        }
      };

      c.on("selection:created", (e) => syncSelection(e.selected?.[0] || null));
      c.on("selection:updated", (e) => syncSelection(e.selected?.[0] || null));
      c.on("selection:cleared", () => syncSelection(null));
      c.on("text:changed", (e) => {
        const t = e.target as fabric.IText;
        if (t) setTextInput(t.text || "");
      });

      // Mouse-wheel zoom & drag-to-pan viewport interactions
      let isDraggingStage = false;
      let lastPanX = 0;
      let lastPanY = 0;

      const clampPan = (vpt: number[], cw: number, ch: number) => {
        const z = vpt[0] || 1;
        if (z <= 1.01) {
          vpt[4] = 0;
          vpt[5] = 0;
          return;
        }
        vpt[4] = Math.min(0, Math.max(cw - cw * z, vpt[4] ?? 0));
        vpt[5] = Math.min(0, Math.max(ch - ch * z, vpt[5] ?? 0));
      };

      c.on("mouse:wheel", (opt) => {
        const e = opt.e;
        const delta = e.deltaY;
        let nextZoom = c.getZoom() * Math.pow(0.999, delta);
        nextZoom = Math.max(1, Math.min(3, nextZoom));
        const cw = c.getWidth();
        const ch = c.getHeight();
        const pointer = c.getPointer(e, true);
        c.zoomToPoint(new fabricLib.Point(pointer.x, pointer.y), nextZoom);
        const vpt = c.viewportTransform;
        if (vpt) {
          clampPan(vpt, cw, ch);
          c.setViewportTransform(vpt);
        }
        setZoomPct(Math.round(nextZoom * 100));
        e.preventDefault();
        e.stopPropagation();
      });

      c.on("mouse:down", (opt) => {
        const z = c.getZoom();
        const hitEmptyOrZone =
          !opt.target || opt.target.name === "safeZone" || opt.target.name === "safeZoneLabel";
        if (panModeRef.current || (z > 1.05 && hitEmptyOrZone)) {
          isDraggingStage = true;
          c.selection = false;
          const ev = opt.e as MouseEvent | TouchEvent;
          const client = "touches" in ev && ev.touches[0] ? ev.touches[0] : (ev as MouseEvent);
          lastPanX = client.clientX;
          lastPanY = client.clientY;
        }
      });

      c.on("mouse:move", (opt) => {
        if (!isDraggingStage) return;
        const ev = opt.e as MouseEvent | TouchEvent;
        const client = "touches" in ev && ev.touches[0] ? ev.touches[0] : (ev as MouseEvent);
        const vpt = c.viewportTransform;
        if (vpt) {
          vpt[4] += client.clientX - lastPanX;
          vpt[5] += client.clientY - lastPanY;
          clampPan(vpt, c.getWidth(), c.getHeight());
          c.requestRenderAll();
        }
        lastPanX = client.clientX;
        lastPanY = client.clientY;
      });

      c.on("mouse:up", () => {
        if (isDraggingStage) {
          isDraggingStage = false;
          c.selection = !panModeRef.current;
          c.requestRenderAll();
        }
      });

      setCanvas(c);

      resizeObserver = new ResizeObserver(() => {
        if (!containerRef.current || !canvasInstance || disposed) return;
        const nw = containerRef.current.clientWidth;
        const nh = containerRef.current.clientHeight;
        if (nw <= 0 || nh <= 0) return;

        const prevW = canvasInstance.getWidth() || nw;
        const prevH = canvasInstance.getHeight() || nh;
        canvasInstance.setDimensions({ width: nw, height: nh });

        const bg = canvasInstance.backgroundImage;
        if (bg && typeof bg !== "string") {
          const rotated90 = baseAngleRef.current === 90 || baseAngleRef.current === 270;
          const bw = rotated90 ? bg.height || 1 : bg.width || 1;
          const bh = rotated90 ? bg.width || 1 : bg.height || 1;
          const scale = Math.min((nw * 0.97) / bw, (nh * 0.97) / bh);
          bg.set({
            left: nw / 2,
            top: nh / 2,
            scaleX: scale,
            scaleY: scale,
            angle: baseAngleRef.current,
          });
        }

        if (guidePresetRef.current !== "custom") {
          const nextZone = getZoneRect(guidePresetRef.current, nw, nh, defaultPlateRef.current);
          sz.set({
            left: nextZone.left,
            top: nextZone.top,
            width: nextZone.width,
            height: nextZone.height,
            scaleX: 1,
            scaleY: 1,
          });
          sz.setCoords();
          const sb = sz.getBoundingRect();
          szLabel.set({ left: sb.left + 4, top: Math.max(4, sb.top - 16) });
        }

        if (prevW > 0 && prevH > 0 && (prevW !== nw || prevH !== nh)) {
          const rx = nw / prevW;
          const ry = nh / prevH;
          canvasInstance.getObjects().forEach((o) => {
            if (o.name === "safeZone" || o.name === "safeZoneLabel") return;
            o.set({ left: (o.left ?? 0) * rx, top: (o.top ?? 0) * ry });
            o.setCoords();
          });
        }

        canvasInstance.renderAll();
      });
      resizeObserver.observe(containerRef.current);
    });

    return () => {
      disposed = true;
      if (resizeObserver) resizeObserver.disconnect();
      if (canvasInstance) canvasInstance.dispose();
    };
  }, [mounted]);

  // Re-calibrate plate zone smoothly whenever the selected piece changes
  const plateTop = defaultPlate?.top;
  const plateLeft = defaultPlate?.left;
  const plateWidth = defaultPlate?.width;
  const plateHeight = defaultPlate?.height;
  const plateInk = defaultPlate?.ink;

  useEffect(() => {
    if (!canvas || !safeZone || guidePresetRef.current !== "plate") return;
    const w = canvas.getWidth() || 360;
    const h = canvas.getHeight() || 320;
    const nextPlate: Plate | undefined =
      plateTop && plateLeft && plateWidth
        ? {
            top: plateTop,
            left: plateLeft,
            width: plateWidth,
            height: plateHeight,
            ink: plateInk ?? "ink",
          }
        : undefined;
    const nextZone = getZoneRect("plate", w, h, nextPlate);
    safeZone.set({
      left: nextZone.left,
      top: nextZone.top,
      width: nextZone.width,
      height: nextZone.height,
      scaleX: 1,
      scaleY: 1,
    });
    safeZone.setCoords();
    const lbl = canvas.getObjects().find((o) => o.name === "safeZoneLabel") as
      fabric.Text | undefined;
    if (lbl) {
      const bound = safeZone.getBoundingRect();
      lbl.set({
        text: nextZone.label,
        left: bound.left + 4,
        top: Math.max(4, bound.top - 16),
      });
    }
    canvas.requestRenderAll();
  }, [canvas, safeZone, plateTop, plateLeft, plateWidth, plateHeight, plateInk]);

  // ─── SWAP BASE TROPHY PHOTO WITHOUT RESETTING USER LAYERS ──────────────────
  useEffect(() => {
    if (!canvas) return;
    let cancelled = false;

    const loadBase = async () => {
      if (!baseImage) {
        canvas.setBackgroundImage(null as unknown as fabric.Image, canvas.renderAll.bind(canvas));
        return;
      }
      try {
        const res = await fetch(baseImage);
        if (!res.ok || cancelled) return;
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        fabricModRef.current?.Image.fromURL(
          objectUrl,
          (img) => {
            URL.revokeObjectURL(objectUrl);
            if (!img || cancelled) return;
            const w = canvas.getWidth() || 360;
            const h = canvas.getHeight() || 320;
            const rotated90 = baseAngleRef.current === 90 || baseAngleRef.current === 270;
            const bw = rotated90 ? img.height || 1 : img.width || 1;
            const bh = rotated90 ? img.width || 1 : img.height || 1;
            const scale = Math.min((w * 0.97) / bw, (h * 0.97) / bh);
            img.set({
              originX: "center",
              originY: "center",
              left: w / 2,
              top: h / 2,
              scaleX: scale,
              scaleY: scale,
              angle: baseAngleRef.current,
              selectable: false,
              evented: false,
              name: "bgProduct",
            });
            canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
          },
          { crossOrigin: "anonymous" },
        );
      } catch {
        // Offline / fallback canvas still renders user layers cleanly
      }
    };

    void loadBase();
    return () => {
      cancelled = true;
    };
  }, [canvas, baseImage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if ((e.key === "Delete" || e.key === "Backspace") && canvas) {
        const active = canvas.getActiveObject();
        if (
          active &&
          !(active as fabric.IText).isEditing &&
          active.name !== "safeZone" &&
          active.name !== "safeZoneLabel"
        ) {
          canvas.remove(active);
          canvas.discardActiveObject();
          canvas.renderAll();
          setSelectedObject(null);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canvas]);

  // ─── TEXT CONTROLS ─────────────────────────────────────────────────────────

  const addNewText = (initial = "Citation Line"): fabric.IText | null => {
    const fabricLib = fabricModRef.current;
    if (!canvas || !safeZone || !fabricLib) return null;
    const sb = safeZone.getBoundingRect();
    const existingTextCount = canvas
      .getObjects()
      .filter((o) => o.type === "i-text" || o.type === "text").length;
    const verticalOffset = existingTextCount > 0 ? Math.min(28, existingTextCount * 14) : 0;
    const t = new fabricLib.IText(initial, {
      left: sb.left + sb.width / 2,
      top: Math.min(sb.top + sb.height - 12, sb.top + sb.height / 2 + verticalOffset),
      originX: "center",
      originY: "center",
      fontFamily: selectedFont,
      fontSize,
      fontWeight: isBold ? "bold" : "normal",
      fontStyle: isItalic ? "italic" : "normal",
      fill: textColor,
      textAlign,
      transparentCorners: false,
      cornerColor: "#712125",
      cornerSize: 14,
      cornerStyle: "circle",
      borderColor: "#712125",
      borderScaleFactor: 2,
    });
    canvas.add(t);
    canvas.setActiveObject(t);
    setSelectedObject(t);
    setTextInput(initial);
    setLayerRevision((r) => r + 1);
    canvas.renderAll();
    setActiveTab("text");
    return t;
  };

  const getOrCreateActiveText = (fallbackText: string): fabric.IText | null => {
    if (!canvas) return null;
    const active = canvas.getActiveObject();
    if (active && (active.type === "i-text" || active.type === "text")) {
      return active as fabric.IText;
    }
    const existing = canvas.getObjects().find((o) => o.type === "i-text" || o.type === "text") as
      fabric.IText | undefined;
    if (existing) {
      canvas.setActiveObject(existing);
      setSelectedObject(existing);
      return existing;
    }
    return addNewText(fallbackText);
  };

  const handleTextChange = (val: string) => {
    setTextInput(val);
    const active = getOrCreateActiveText(val || "Recipient Name");
    if (active && canvas) {
      active.set("text", val);
      canvas.renderAll();
    }
  };

  const handleFontChange = (fontVal: string) => {
    setSelectedFont(fontVal);
    const active = getOrCreateActiveText(textInput);
    if (active && canvas) {
      active.set("fontFamily", fontVal);
      canvas.renderAll();
    }
  };

  const handleFontSizeChange = (size: number) => {
    const clamped = Math.max(12, Math.min(96, size));
    setFontSize(clamped);
    const active = getOrCreateActiveText(textInput);
    if (active && canvas) {
      active.set("fontSize", clamped);
      canvas.renderAll();
    }
  };

  const handleColorChange = (col: string) => {
    setTextColor(col);
    const active = getOrCreateActiveText(textInput);
    if (active && canvas) {
      active.set("fill", col);
      canvas.renderAll();
    }
  };

  const toggleBold = () => {
    const next = !isBold;
    setIsBold(next);
    const active = getOrCreateActiveText(textInput);
    if (active && canvas) {
      active.set("fontWeight", next ? "bold" : "normal");
      canvas.renderAll();
    }
  };

  const toggleItalic = () => {
    const next = !isItalic;
    setIsItalic(next);
    const active = getOrCreateActiveText(textInput);
    if (active && canvas) {
      active.set("fontStyle", next ? "italic" : "normal");
      canvas.renderAll();
    }
  };

  const handleAlignChange = (align: "left" | "center" | "right") => {
    setTextAlign(align);
    const active = getOrCreateActiveText(textInput);
    if (active && canvas) {
      active.set("textAlign", align);
      canvas.renderAll();
    }
  };

  // ─── LOGO & IMAGE CONTROLS ─────────────────────────────────────────────────

  const applyBrandingFilter = (
    img: fabric.Image,
    method: string,
    keepOriginal = preserveLogoColor,
  ) => {
    const fabricLib = fabricModRef.current;
    if (!img || !fabricLib) return;
    if (keepOriginal || method === "full_color") {
      img.filters = [];
      img.applyFilters();
      return;
    }
    const filters: fabric.IBaseFilter[] = [];
    if (method === "laser" || method === "sandblast") {
      filters.push(
        new fabricLib.Image.filters.Grayscale(),
        new fabricLib.Image.filters.Contrast({ contrast: 0.45 }),
      );
    } else if (method === "gold_foil") {
      filters.push(
        new fabricLib.Image.filters.Sepia(),
        new fabricLib.Image.filters.HueRotation({ rotation: 0.14 }),
        new fabricLib.Image.filters.Brightness({ brightness: 0.18 }),
      );
    } else if (method === "co2_laser") {
      filters.push(
        new fabricLib.Image.filters.Grayscale(),
        new fabricLib.Image.filters.Brightness({ brightness: -0.15 }),
        new fabricLib.Image.filters.Contrast({ contrast: 0.35 }),
      );
    }
    img.filters = filters;
    img.applyFilters();
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fabricLib = fabricModRef.current;
    if (!canvas || !safeZone || !fabricLib) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const isSvg = file.type === "image/svg+xml";
    const reader = new FileReader();

    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl !== "string") return;
      const sb = safeZone.getBoundingRect();
      const targetW = Math.min(sb.width * 0.65, 160);
      logoBaseWidthRef.current = targetW;

      if (isSvg) {
        fabricLib.loadSVGFromString(dataUrl, (objects, options) => {
          const group = fabricLib.util.groupSVGElements(objects, options);
          if ((group.width || 0) > targetW) group.scaleToWidth(targetW);
          group.set({
            left: sb.left + sb.width / 2,
            top: sb.top + sb.height / 2,
            originX: "center",
            originY: "center",
            transparentCorners: false,
            cornerColor: "#712125",
            cornerSize: 14,
            cornerStyle: "circle",
            borderColor: "#712125",
            borderScaleFactor: 2,
          });
          canvas.add(group);
          canvas.setActiveObject(group);
          setSelectedObject(group);
          setLogoScalePct(100);
          setLayerRevision((r) => r + 1);
          canvas.renderAll();
          setActiveTab("logo");
        });
      } else {
        fabricLib.Image.fromURL(dataUrl, (img) => {
          if ((img.width || 0) > targetW) img.scaleToWidth(targetW);
          img.set({
            left: sb.left + sb.width / 2,
            top: sb.top + sb.height / 2,
            originX: "center",
            originY: "center",
            transparentCorners: false,
            cornerColor: "#712125",
            cornerSize: 14,
            cornerStyle: "circle",
            borderColor: "#712125",
            borderScaleFactor: 2,
          });
          applyBrandingFilter(img, brandingMethod);
          canvas.add(img);
          canvas.setActiveObject(img);
          setSelectedObject(img);
          setLogoScalePct(100);
          setLayerRevision((r) => r + 1);
          canvas.renderAll();
          setActiveTab("logo");
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleLogoScaleChange = (pct: number) => {
    setLogoScalePct(pct);
    if (!canvas || !selectedObject) return;
    if (selectedObject.type === "image" || selectedObject.type === "group") {
      const desiredW = (logoBaseWidthRef.current || 150) * (pct / 100);
      selectedObject.scaleToWidth(desiredW);
      selectedObject.setCoords();
      canvas.renderAll();
    }
  };

  const handleBrandingMethodChange = (methodId: string) => {
    setBrandingMethod(methodId);
    if (!canvas) return;
    canvas.getObjects().forEach((o) => {
      if (o.type === "image") {
        applyBrandingFilter(o as fabric.Image, methodId);
      }
    });
    const methodInk: Record<string, string> = {
      laser: "#334155",
      sandblast: "#475569",
      gold_foil: "#C79A32",
      co2_laser: "#5C3A21",
      full_color: "#1B0D0F",
    };
    const nextInk = methodInk[methodId];
    if (nextInk) {
      canvas.getObjects().forEach((o) => {
        if (o.type === "i-text" || o.type === "text") {
          (o as fabric.IText).set("fill", nextInk);
        }
      });
      setTextColor(nextInk);
    }
    canvas.renderAll();
  };

  // ─── 1-TAP ALIGNMENT PRESETS ───────────────────────────────────────────────

  const snapAlignment = (pos: "center" | "top" | "bottom" | "left" | "right" | "fit") => {
    if (!canvas || !safeZone) return;
    const target =
      selectedObject ??
      canvas.getObjects().find((o) => o.name !== "safeZone" && o.name !== "safeZoneLabel");
    if (!target) return;
    const sb = safeZone.getBoundingRect();

    if (pos === "center") {
      target.set({
        left: sb.left + sb.width / 2,
        top: sb.top + sb.height / 2,
        originX: "center",
        originY: "center",
      });
    } else if (pos === "top") {
      target.set({
        left: sb.left + sb.width / 2,
        top: sb.top + sb.height * 0.25,
        originX: "center",
        originY: "center",
      });
    } else if (pos === "bottom") {
      target.set({
        left: sb.left + sb.width / 2,
        top: sb.top + sb.height * 0.75,
        originX: "center",
        originY: "center",
      });
    } else if (pos === "left") {
      target.set({
        left: sb.left + sb.width * 0.3,
        top: sb.top + sb.height / 2,
        originX: "center",
        originY: "center",
      });
    } else if (pos === "right") {
      target.set({
        left: sb.left + sb.width * 0.7,
        top: sb.top + sb.height / 2,
        originX: "center",
        originY: "center",
      });
    } else if (pos === "fit" && target.width) {
      target.scaleToWidth(sb.width * 0.85);
      target.set({
        left: sb.left + sb.width / 2,
        top: sb.top + sb.height / 2,
        originX: "center",
        originY: "center",
      });
    }

    target.setCoords();
    canvas.setActiveObject(target);
    canvas.renderAll();
  };

  const rotateActiveObject = (degrees = 90) => {
    if (!canvas || !selectedObject) return;
    selectedObject.rotate(((selectedObject.angle || 0) + degrees) % 360);
    selectedObject.setCoords();
    canvas.renderAll();
  };

  const removeSelected = () => {
    if (!canvas || !selectedObject) return;
    canvas.remove(selectedObject);
    canvas.discardActiveObject();
    canvas.renderAll();
    setSelectedObject(null);
    setLayerRevision((r) => r + 1);
  };

  const clearCanvas = () => {
    if (!canvas) return;
    canvas
      .getObjects()
      .filter((o) => o.name !== "safeZone" && o.name !== "safeZoneLabel")
      .forEach((o) => canvas.remove(o));
    canvas.discardActiveObject();
    canvas.renderAll();
    setSelectedObject(null);
    setTextInput("");
    setLayerRevision((r) => r + 1);
  };

  const applyStageZoom = (nextPct: number, focusX?: number, focusY?: number) => {
    if (!canvas) return;
    const clampedPct = Math.max(100, Math.min(300, Math.round(nextPct)));
    const zoom = clampedPct / 100;
    const cw = canvas.getWidth() || 360;
    const ch = canvas.getHeight() || 320;
    if (zoom <= 1.01) {
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      setZoomPct(100);
      setPanMode(false);
      canvas.selection = true;
      canvas.requestRenderAll();
      return;
    }
    const targetX = focusX ?? cw / 2;
    const targetY = focusY ?? ch / 2;
    const panX = Math.min(0, Math.max(cw - cw * zoom, cw / 2 - targetX * zoom));
    const panY = Math.min(0, Math.max(ch - ch * zoom, ch / 2 - targetY * zoom));
    canvas.setViewportTransform([zoom, 0, 0, zoom, panX, panY]);
    setZoomPct(clampedPct);
    canvas.requestRenderAll();
  };

  const toggleFocusPlateZoom = () => {
    if (!canvas) return;
    if (zoomPct >= 175) {
      applyStageZoom(100);
      return;
    }
    const cx = safeZone?.left ?? canvas.getWidth() / 2;
    const cy = safeZone?.top ?? canvas.getHeight() / 2;
    applyStageZoom(215, cx, cy);
  };

  const rotateBaseAngle = () => {
    if (!canvas) return;
    const nextAngle = ((baseAngle + 90) % 360) as 0 | 90 | 180 | 270;
    setBaseAngle(nextAngle);
    baseAngleRef.current = nextAngle;
    const bg = canvas.backgroundImage;
    if (bg && typeof bg !== "string") {
      const w = canvas.getWidth() || 360;
      const h = canvas.getHeight() || 320;
      const rotated90 = nextAngle === 90 || nextAngle === 270;
      const bw = rotated90 ? bg.height || 1 : bg.width || 1;
      const bh = rotated90 ? bg.width || 1 : bg.height || 1;
      const scale = Math.min((w * 0.97) / bw, (h * 0.97) / bh);
      bg.set({
        left: w / 2,
        top: h / 2,
        scaleX: scale,
        scaleY: scale,
        angle: nextAngle,
      });
      canvas.requestRenderAll();
    }
  };

  const togglePanMode = () => {
    const next = !panMode;
    setPanMode(next);
    if (canvas) {
      canvas.selection = !next;
      canvas.defaultCursor = next ? "grab" : "default";
      canvas.requestRenderAll();
    }
  };

  // ─── SAVE & EXPORT FULFILLMENT ─────────────────────────────────────────────

  const handleSave = async () => {
    if (!canvas) return;
    setSaving(true);
    setSaveError(null);

    const prevVpt = canvas.viewportTransform ? ([...canvas.viewportTransform] as number[]) : null;
    try {
      canvas.discardActiveObject();
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      canvas.getObjects().forEach((o) => {
        if (o.name === "safeZone" || o.name === "safeZoneLabel") o.set("opacity", 0);
      });
      canvas.renderAll();

      const dataUrl = canvas.toDataURL({ format: "png", quality: 1, multiplier: 2 });

      canvas.getObjects().forEach((o) => {
        if (o.name === "safeZone") o.set("opacity", 1);
        if (o.name === "safeZoneLabel") o.set("opacity", 0.9);
      });
      if (prevVpt && prevVpt.length === 6) {
        canvas.setViewportTransform(prevVpt);
      }
      canvas.renderAll();

      const objects = canvas
        .getObjects()
        .filter((o) => o.name !== "safeZone" && o.name !== "safeZoneLabel");
      const textElements: CustomizerTextElement[] = objects
        .filter((o) => o.type === "i-text" || o.type === "text")
        .map((o) => {
          const t = o as fabric.IText;
          return {
            text: t.text ?? "",
            font: t.fontFamily ?? FONTS[0].value,
            size: Math.round((t.fontSize ?? 26) * (t.scaleX ?? 1)),
            color: typeof t.fill === "string" ? t.fill : "#1B0D0F",
            x: Math.round(t.left ?? 0),
            y: Math.round(t.top ?? 0),
            bold: t.fontWeight === "bold" || t.fontWeight === "700" || t.fontWeight === "800",
            italic: t.fontStyle === "italic",
          };
        });
      const hasLogo = objects.some((o) => o.type === "image" || o.type === "group");

      let finalUrl: string | null = dataUrl;
      try {
        const res = await fetch("/api/customizations/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: dataUrl }),
        });
        if (res.ok) {
          const uploadJson = (await res.json()) as { url?: string };
          if (uploadJson.url) finalUrl = uploadJson.url;
        }
      } catch {
        // Fallback to inline preview URL if offline or upload storage unconfigured
      }

      const texts = textElements.map((t) => t.text.trim()).filter(Boolean);
      const summaryParts: string[] = [];
      if (texts.length > 0) summaryParts.push(`"${texts.join(" / ")}"`);
      if (hasLogo) summaryParts.push("Custom Logo");

      const names = bulkNames.trim()
        ? bulkNames
            .split("\n")
            .map((n) => n.split(",")[0]?.trim() ?? "")
            .filter(Boolean)
        : [];
      const calculatedQty = names.length > 0 ? names.length : 1;
      if (names.length > 0) summaryParts.push(`Bulk (${names.length} names)`);

      const selectedMethodMeta =
        BRANDING_METHODS.find((m) => m.id === brandingMethod) ?? BRANDING_METHODS[0];
      const normalizedLines: [string, string, string] = [
        (texts[0] ?? "").slice(0, 100),
        (texts[1] ?? "").slice(0, 100),
        (texts[2] ?? "").slice(0, 100),
      ];

      const detail: CustomizationSavedDetail = {
        imageUrl: finalUrl,
        text: summaryParts.join(" · ") || "Custom Design",
        lines: normalizedLines,
        quantity: calculatedQty,
        brandingMethodId: selectedMethodMeta.brandingMethodId,
        fulfillmentPayload: {
          product_name: productName,
          customization_type: selectedMethodMeta.label,
          branding_method_id: selectedMethodMeta.brandingMethodId,
          text_elements: textElements,
          has_logo: hasLogo,
          bulk_names: names,
          preview_url: finalUrl,
        },
      };

      window.dispatchEvent(new CustomEvent("customizationSaved", { detail }));
      onSaved?.(detail);

      setSaved(true);
      if (mode === "modal" && onClose) {
        window.setTimeout(onClose, 750);
      } else {
        window.setTimeout(() => setSaved(false), 1600);
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save design. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const userObjects =
    canvas?.getObjects().filter((o) => o.name !== "safeZone" && o.name !== "safeZoneLabel") ?? [];

  const syncGuideLabel = (c: fabric.Canvas, sz: fabric.Rect, labelText?: string) => {
    const lbl = c.getObjects().find((o) => o.name === "safeZoneLabel") as fabric.Text | undefined;
    if (!lbl) return;
    const bound = sz.getBoundingRect();
    if (labelText) lbl.set("text", labelText);
    lbl.set({
      left: bound.left + 4,
      top: Math.max(4, bound.top - 16),
      visible: sz.visible,
    });
  };

  const applyGuidePreset = (preset: "center" | "wide" | "plate" | "full") => {
    if (!canvas || !safeZone) return;
    const w = canvas.getWidth();
    const h = canvas.getHeight();
    const zone = getZoneRect(preset, w, h, defaultPlateRef.current);

    safeZone.set({
      left: zone.left,
      top: zone.top,
      width: zone.width,
      height: zone.height,
      scaleX: 1,
      scaleY: 1,
      visible: true,
    });
    safeZone.setCoords();
    syncGuideLabel(canvas, safeZone, zone.label);
    setShowGuide(true);
    setGuidePreset(preset);
    canvas.requestRenderAll();
  };

  const toggleGuideVisibility = () => {
    if (!canvas || !safeZone) return;
    const next = !showGuide;
    safeZone.set("visible", next);
    const lbl = canvas.getObjects().find((o) => o.name === "safeZoneLabel");
    if (lbl) lbl.set("visible", next);
    if (!next && adjustingGuide) {
      safeZone.set({ selectable: false, evented: false });
      setAdjustingGuide(false);
      canvas.discardActiveObject();
    }
    setShowGuide(next);
    canvas.requestRenderAll();
  };

  const toggleAdjustGuide = () => {
    if (!canvas || !safeZone) return;
    const next = !adjustingGuide;
    if (next && !showGuide) {
      safeZone.set("visible", true);
      setShowGuide(true);
    }
    safeZone.set({
      selectable: next,
      evented: next,
      hasControls: next,
      hasBorders: next,
      borderColor: "#E5BF68",
      cornerColor: "#E5BF68",
      cornerStyle: "circle",
      transparentCorners: false,
    });
    if (next) {
      setGuidePreset("custom");
      canvas.setActiveObject(safeZone);
      const onMoveOrScale = () => {
        syncGuideLabel(canvas, safeZone, "CUSTOM ZONE");
      };
      safeZone.off("moving");
      safeZone.off("scaling");
      safeZone.on("moving", onMoveOrScale);
      safeZone.on("scaling", onMoveOrScale);
    } else {
      canvas.discardActiveObject();
    }
    setAdjustingGuide(next);
    canvas.requestRenderAll();
  };

  if (!mounted) return null;

  const activeMethodMeta =
    BRANDING_METHODS.find((m) => m.id === brandingMethod) ?? BRANDING_METHODS[0];
  const parsedBulkNames = bulkNames.trim()
    ? bulkNames
        .split("\n")
        .map((n) => n.split(",")[0]?.trim() ?? "")
        .filter(Boolean)
    : [];

  const textLayers = userObjects.filter(
    (o) => o.type === "i-text" || o.type === "text",
  ) as fabric.IText[];

  const selectCanvasObject = (obj: fabric.Object) => {
    if (!canvas) return;
    canvas.setActiveObject(obj);
    setSelectedObject(obj);
    if (obj.type === "i-text" || obj.type === "text") {
      const t = obj as fabric.IText;
      setTextInput(t.text || "");
      setSelectedFont(t.fontFamily || FONTS[0].value);
      setFontSize(Math.round(t.fontSize || 24));
      setTextColor((t.fill as string) || "#1B0D0F");
      setIsBold(t.fontWeight === "bold" || t.fontWeight === "700" || t.fontWeight === "800");
      setIsItalic(t.fontStyle === "italic");
      setTextAlign((t.textAlign as "left" | "center" | "right") || "center");
    }
    canvas.requestRenderAll();
  };

  const inspectorTabs = [
    ...(specsTabContent ? [{ id: "specs" as const, label: "Specs", Icon: SlidersHorizontal }] : []),
    { id: "text" as const, label: "Text", Icon: Type },
    { id: "logo" as const, label: "Logo", Icon: ImageIcon },
    { id: "method" as const, label: "Finish", Icon: Sparkles },
    { id: "align" as const, label: "Align", Icon: Move },
    { id: "bulk" as const, label: "Bulk", Icon: Layers },
  ];

  const studioShell = (
    <div
      className={
        mode === "modal"
          ? "fixed inset-0 z-200 flex flex-col overflow-hidden bg-[#12080a] font-sans text-[#fff8eb]"
          : "flex flex-col rounded-3xl border border-[#e5bf68]/30 bg-[#12080a] font-sans text-[#fff8eb] shadow-[0_24px_54px_rgb(20_8_10/32%)] md:h-[calc(100svh-10.5rem)] md:min-h-[600px] md:max-h-[860px] md:overflow-hidden"
      }
      role={mode === "modal" ? "dialog" : undefined}
      aria-modal={mode === "modal" ? "true" : undefined}
      aria-label={`Customize ${productName}`}
    >
      {/* ── TOP HEADER BAR ── */}
      <header className="z-30 flex min-h-13 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#1b0d0f] px-2.5 py-2 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {mode === "modal" && onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-xl text-[#fff8eb]/75 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Close customizer"
            >
              <X className="size-5" />
            </button>
          ) : onChangePiece ? (
            <button
              type="button"
              onClick={onChangePiece}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 text-[11px] font-semibold text-[#f2d58e] transition-colors hover:border-[#e5bf68] hover:bg-white/10 sm:px-2.5 sm:text-xs"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden sm:inline">Change Piece</span>
            </button>
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xs font-semibold text-[#fff8eb] sm:text-sm md:text-base">
              {productName}
            </h1>
            <p className="flex items-center gap-1.5 truncate font-mono text-[10px] font-medium text-[#e5bf68] sm:text-[11px]">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeMethodMeta.swatch }}
              />
              <span className="truncate">
                {activeMethodMeta.label}
                {parsedBulkNames.length > 0 ? ` · ${parsedBulkNames.length} names` : ""}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {headerRight}
          {userObjects.length > 0 ? (
            <button
              type="button"
              onClick={clearCanvas}
              aria-label="Reset canvas"
              className="inline-flex min-h-9 items-center gap-1 rounded-xl px-2 text-xs text-[#fff8eb]/75 transition-colors hover:bg-white/5 hover:text-red-400"
            >
              <RefreshCw className="size-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || userObjects.length === 0 || saved}
            className={`flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-md transition-all sm:min-h-10 sm:px-4 md:px-5 md:text-sm ${
              saved
                ? "bg-emerald-600 text-white"
                : userObjects.length === 0
                  ? "cursor-not-allowed bg-white/10 text-zinc-500"
                  : "bg-[#c79a32] text-[#230c0f] hover:bg-[#d8ab43] active:scale-95"
            }`}
          >
            {saved ? (
              <>
                <CheckCircle2 className="size-4" />
                <span>Saved</span>
              </>
            ) : saving ? (
              <span>Saving…</span>
            ) : (
              <>
                <Check className="size-4" />
                <span>{primaryLabel ?? "Save & Apply"}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── MAIN WORKSPACE: STICKY CANVAS TOP ON MOBILE, SPLIT LEFT/RIGHT ON DESKTOP ── */}
      <div
        className={`flex min-h-0 flex-1 flex-col md:flex-row ${
          mode === "modal" ? "overflow-hidden" : "md:overflow-hidden"
        }`}
      >
        {/* PRODUCT STAGE */}
        <section
          className={`flex shrink-0 flex-col items-center justify-center bg-linear-to-b from-[#1b0d0f] to-[#12080a] p-2.5 sm:p-4 md:static md:h-auto md:flex-1 ${
            mode === "embedded"
              ? "sticky top-14 z-20 h-[36svh] min-h-[240px] max-h-[340px] rounded-t-3xl md:max-h-none md:rounded-none"
              : "relative h-[43vh]"
          }`}
        >
          {/* Single-Line Scrollable Print Zone Guide Bar */}
          <div className="no-scrollbar z-20 mb-2 flex w-full max-w-full items-center justify-start gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap sm:justify-center">
            <span className="mr-0.5 shrink-0 font-mono text-[10px] font-semibold text-[#fff8eb]/70">
              Zone:
            </span>
            {(
              [
                { id: "plate", label: defaultPlate ? "Piece Plate" : "Lower Plate" },
                { id: "center", label: "Center" },
                { id: "wide", label: "Wide" },
                { id: "full", label: "Full" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyGuidePreset(p.id)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  showGuide && guidePreset === p.id
                    ? "border-[#c79a32] bg-[#712125] text-[#fff8eb]"
                    : "border-white/12 bg-white/5 text-[#fff8eb]/80 hover:bg-white/10"
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={toggleAdjustGuide}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                adjustingGuide
                  ? "border-[#e5bf68] bg-[#c79a32] text-[#230c0f]"
                  : "border-white/12 bg-white/5 text-[#e5bf68] hover:bg-white/10"
              }`}
            >
              {adjustingGuide ? "Done" : "Resize"}
            </button>
            <button
              type="button"
              onClick={toggleGuideVisibility}
              className="shrink-0 rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#fff8eb]/80 transition-colors hover:bg-white/10"
            >
              {showGuide ? "Hide" : "Show"}
            </button>
          </div>

          <div
            ref={containerRef}
            className={`relative min-h-0 w-full max-w-[min(100%,360px)] flex-1 overflow-hidden rounded-2xl border border-[#e5bf68]/25 bg-[#fbf7ef] shadow-2xl sm:max-w-md md:flex-none md:max-h-135 md:max-w-lg md:rounded-3xl lg:max-w-xl ${
              CANVAS_ASPECT[materialType] ?? CANVAS_ASPECT.default
            }`}
          >
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
          </div>

          {/* Floating Interactive Zoom, Pan & Multi-Angle Stage Bar */}
          <div className="no-scrollbar z-20 mt-2 flex w-full max-w-full items-center justify-start gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap sm:justify-center">
            <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/12 bg-black/75 px-2 py-1 text-[11px] text-[#fff8eb]/90 backdrop-blur-md">
              <button
                type="button"
                onClick={toggleFocusPlateZoom}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold transition-colors ${
                  zoomPct >= 175
                    ? "bg-[#c79a32] text-[#230c0f]"
                    : "text-[#f2d58e] hover:bg-white/10"
                }`}
                title="Zoom directly onto engraving plate"
              >
                <Focus className="size-3" />
                <span>{zoomPct >= 175 ? "Reset 1×" : "Focus Plate"}</span>
              </button>
              <span className="text-white/25">|</span>
              <button
                type="button"
                disabled={zoomPct <= 100}
                onClick={() => applyStageZoom(zoomPct - 40)}
                aria-label="Zoom out"
                className="grid size-6 place-items-center rounded-full hover:bg-white/10 disabled:opacity-35"
              >
                <ZoomOut className="size-3" />
              </button>
              <span className="min-w-9 text-center font-mono text-[10px] tabular-nums">
                {zoomPct}%
              </span>
              <button
                type="button"
                disabled={zoomPct >= 300}
                onClick={() => applyStageZoom(zoomPct + 40)}
                aria-label="Zoom in"
                className="grid size-6 place-items-center rounded-full hover:bg-white/10 disabled:opacity-35"
              >
                <ZoomIn className="size-3" />
              </button>
              {zoomPct > 100 ? (
                <>
                  <span className="text-white/25">|</span>
                  <button
                    type="button"
                    onClick={togglePanMode}
                    aria-pressed={panMode}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      panMode
                        ? "bg-[#712125] text-[#fff8eb]"
                        : "text-[#fff8eb]/80 hover:bg-white/10"
                    }`}
                  >
                    <Hand className="size-3" />
                    <span>Pan</span>
                  </button>
                </>
              ) : null}
              <span className="text-white/25">|</span>
              <button
                type="button"
                onClick={rotateBaseAngle}
                title="Rotate product photo 90°"
                aria-label="Rotate product photo 90 degrees"
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] text-[#fff8eb]/80 hover:bg-white/10"
              >
                <RotateCw className="size-3" />
                <span>{baseAngle}°</span>
              </button>
            </div>

            {baseImages && baseImages.length > 1 && onSelectBaseIndex ? (
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/12 bg-black/75 px-2 py-1 text-[11px] backdrop-blur-md">
                <span className="px-1 font-mono text-[10px] text-[#fff8eb]/65">Angle:</span>
                {baseImages.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => onSelectBaseIndex(idx)}
                    className={`size-5 rounded-full font-mono text-[10px] font-bold transition-colors ${
                      activeBaseIndex === idx
                        ? "bg-[#c79a32] text-[#230c0f]"
                        : "bg-white/10 text-[#fff8eb]/80 hover:bg-white/20"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            ) : null}

            {selectedObject ? (
              <button
                type="button"
                onClick={removeSelected}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-400/35 bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-red-400 hover:bg-red-500/15"
              >
                <Trash2 className="size-3" /> Delete
              </button>
            ) : null}
          </div>
        </section>

        {/* INSPECTOR SHEET (FLOWING BOTTOM ON MOBILE EMBEDDED, SIDEBAR ON DESKTOP) */}
        <aside
          className={`flex w-full flex-col border-t border-white/10 bg-[#1b0d0f] md:min-h-0 md:w-96 md:flex-none md:border-t-0 md:border-l lg:w-108 ${
            mode === "modal" ? "min-h-0 flex-1" : "flex-1 md:flex-none"
          }`}
        >
          {/* Thumb-Friendly Segmented Tabs */}
          <nav
            aria-label="Studio tools"
            className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-b border-white/10 bg-[#12080a]/90 p-1.5"
          >
            {inspectorTabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex min-h-11 min-w-16 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === id
                    ? "bg-[#712125] text-[#fff8eb] shadow-sm"
                    : "text-[#fff8eb]/65 hover:bg-white/5 hover:text-[#fff8eb]"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Tool Controls Body */}
          <div
            className={`flex-1 space-y-5 p-4 md:overflow-y-auto md:p-5 ${
              mode === "modal" ? "overflow-y-auto" : ""
            }`}
          >
            {/* ── SPECS TAB (OPTIONAL FROM /custom) ── */}
            {activeTab === "specs" && specsTabContent ? specsTabContent : null}

            {/* ── TEXT TAB ── */}
            {activeTab === "text" && (
              <div className="space-y-5">
                {textLayers.length > 0 ? (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wider text-[#fff8eb]/70 uppercase">
                        Active Text Layers ({textLayers.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => addNewText("2026 Excellence")}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e5bf68] hover:underline"
                      >
                        <Plus className="size-3" /> New line
                      </button>
                    </div>
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                      {textLayers.map((layer, idx) => {
                        const isCurrent = selectedObject === layer;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => selectCanvasObject(layer)}
                            className={`max-w-44 shrink-0 truncate rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isCurrent
                                ? "border-[#c79a32] bg-[#712125]/45 text-[#fff8eb]"
                                : "border-white/12 bg-white/5 text-[#fff8eb]/75 hover:border-white/25"
                            }`}
                          >
                            {idx + 1}. {layer.text?.trim() || "Empty line"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className="mb-2 block text-xs font-bold text-[#fff8eb]">
                    Engraving Text
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => handleTextChange(e.target.value)}
                      placeholder="Winner name or citation"
                      className="w-full rounded-xl border border-white/15 bg-[#12080a] px-4 py-3 text-sm font-semibold text-[#fff8eb] placeholder:text-[#fff8eb]/40 outline-none focus:border-[#c79a32] focus:ring-1 focus:ring-[#c79a32]"
                    />
                    {textInput && (
                      <button
                        type="button"
                        onClick={() => handleTextChange("")}
                        aria-label="Clear text"
                        className="absolute top-1/2 right-2 flex min-h-8 min-w-8 -translate-y-1/2 items-center justify-center text-[#fff8eb]/60 hover:text-white"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {QUICK_TEXT_TEMPLATES.map((tmpl) => (
                      <button
                        key={tmpl}
                        type="button"
                        onClick={() => handleTextChange(tmpl)}
                        className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#fff8eb]/85 transition-colors hover:border-[#c79a32]/60 hover:bg-white/10"
                      >
                        +{tmpl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Grid */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#fff8eb]">Font</label>
                  <div className="grid grid-cols-2 gap-2">
                    {FONTS.map((f) => (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => handleFontChange(f.value)}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          selectedFont === f.value
                            ? "border-[#c79a32] bg-[#712125]/35 text-[#fff8eb]"
                            : "border-white/10 bg-[#12080a]/70 text-[#fff8eb]/75 hover:border-white/25"
                        }`}
                      >
                        <span className="block text-[11px] text-[#fff8eb]/60">{f.label}</span>
                        <span
                          className="mt-0.5 block truncate text-base font-semibold"
                          style={{ fontFamily: f.value }}
                        >
                          {f.preview}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size Stepper + Slider */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#fff8eb]">
                    <span>Size</span>
                    <span className="font-mono text-[#e5bf68]">{fontSize} pt</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleFontSizeChange(fontSize - 4)}
                      aria-label="Decrease font size"
                      className="flex min-h-10.5 min-w-10.5 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#fff8eb] hover:bg-white/10"
                    >
                      <Minus className="size-4" />
                    </button>
                    <input
                      type="range"
                      min={12}
                      max={96}
                      step={2}
                      value={fontSize}
                      onChange={(e) => handleFontSizeChange(Number(e.target.value))}
                      className="flex-1 cursor-pointer accent-[#c79a32]"
                    />
                    <button
                      type="button"
                      onClick={() => handleFontSizeChange(fontSize + 4)}
                      aria-label="Increase font size"
                      className="flex min-h-10.5 min-w-10.5 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#fff8eb] hover:bg-white/10"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Style & Alignment */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-2 block text-xs font-bold text-[#fff8eb]">Style</label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={toggleBold}
                        aria-label="Toggle bold"
                        className={`flex min-h-10 flex-1 items-center justify-center rounded-xl border transition-colors ${
                          isBold
                            ? "border-[#c79a32] bg-[#712125]/35 text-[#fff8eb]"
                            : "border-white/12 bg-[#12080a] text-[#fff8eb]/60 hover:text-white"
                        }`}
                      >
                        <Bold className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleItalic}
                        aria-label="Toggle italic"
                        className={`flex min-h-10 flex-1 items-center justify-center rounded-xl border transition-colors ${
                          isItalic
                            ? "border-[#c79a32] bg-[#712125]/35 text-[#fff8eb]"
                            : "border-white/12 bg-[#12080a] text-[#fff8eb]/60 hover:text-white"
                        }`}
                      >
                        <Italic className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold text-[#fff8eb]">
                      Text Align
                    </label>
                    <div className="flex gap-1.5">
                      {(
                        [
                          { val: "left", Icon: AlignLeft },
                          { val: "center", Icon: AlignCenter },
                          { val: "right", Icon: AlignRight },
                        ] as const
                      ).map(({ val, Icon }) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleAlignChange(val)}
                          aria-label={`Align ${val}`}
                          className={`flex min-h-10 flex-1 items-center justify-center rounded-xl border transition-colors ${
                            textAlign === val
                              ? "border-[#c79a32] bg-[#712125]/35 text-[#fff8eb]"
                              : "border-white/12 bg-[#12080a] text-[#fff8eb]/60 hover:text-white"
                          }`}
                        >
                          <Icon className="size-4" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Color Swatches */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#fff8eb]">Colour</label>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.value}
                        type="button"
                        onClick={() => handleColorChange(sw.value)}
                        title={sw.name}
                        aria-label={sw.name}
                        className={`size-9 rounded-xl border-2 transition-transform hover:scale-110 ${
                          sw.border
                        } ${
                          textColor === sw.value
                            ? "scale-105 ring-2 ring-[#e5bf68] ring-offset-2 ring-offset-[#1b0d0f]"
                            : ""
                        }`}
                        style={{ backgroundColor: sw.value }}
                      />
                    ))}
                    <label
                      title="Custom color"
                      className="relative flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/10"
                    >
                      <input
                        type="color"
                        value={textColor}
                        onChange={(e) => handleColorChange(e.target.value)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                      <Palette className="size-4 text-[#fff8eb]" />
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => addNewText("2026 Excellence")}
                  className="flex min-h-10.5 w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 py-2.5 text-xs font-bold text-[#fff8eb] transition-colors hover:border-[#c79a32] hover:bg-white/10"
                >
                  <Plus className="size-3.5" />
                  Add Another Text Line
                </button>
              </div>
            )}

            {/* ── LOGO / PHOTO TAB ── */}
            {activeTab === "logo" && (
              <div className="space-y-5">
                {/* Logo tab without assurance paragraph */}
                <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/20 bg-[#12080a] p-6 text-center transition-all hover:border-[#c79a32]">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#712125]/35 text-[#e5bf68]">
                    <ImageIcon className="size-6" />
                  </div>
                  <p className="text-sm font-bold text-[#fff8eb]">Upload Crest or Logo</p>
                  <p className="mt-1 font-mono text-[11px] text-[#fff8eb]/60">
                    PNG · SVG · JPG · WebP
                  </p>
                </label>

                {selectedObject &&
                  (selectedObject.type === "image" || selectedObject.type === "group") && (
                    <div className="space-y-4 rounded-2xl border border-white/12 bg-[#12080a] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#fff8eb]">Logo Controls</span>
                        <button
                          type="button"
                          onClick={removeSelected}
                          className="flex items-center gap-1 text-xs font-semibold text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="size-3.5" /> Remove
                        </button>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#fff8eb]/80">
                          <span>Size</span>
                          <span className="font-mono text-[#e5bf68]">{logoScalePct}%</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={150}
                          step={5}
                          value={logoScalePct}
                          onChange={(e) => handleLogoScaleChange(Number(e.target.value))}
                          className="w-full cursor-pointer accent-[#c79a32]"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => rotateActiveObject(90)}
                          className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                        >
                          <RotateCw className="size-3.5" /> Rotate 90°
                        </button>
                        <button
                          type="button"
                          onClick={() => snapAlignment("center")}
                          className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                        >
                          <AlignCenter className="size-3.5" /> Center
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !preserveLogoColor;
                          setPreserveLogoColor(next);
                          if (canvas && selectedObject?.type === "image") {
                            applyBrandingFilter(
                              selectedObject as fabric.Image,
                              brandingMethod,
                              next,
                            );
                            canvas.renderAll();
                          }
                        }}
                        className={`flex min-h-10 w-full items-center justify-between rounded-xl border px-3 text-xs font-semibold transition-colors ${
                          preserveLogoColor
                            ? "border-[#c79a32] bg-[#712125]/35 text-[#f2d58e]"
                            : "border-white/12 bg-white/5 text-[#fff8eb]/80 hover:bg-white/10"
                        }`}
                      >
                        <span>Keep original brand colours</span>
                        <span className="font-mono text-[10px]">
                          {preserveLogoColor ? "ON" : "FINISH SIM"}
                        </span>
                      </button>
                    </div>
                  )}
              </div>
            )}

            {/* ── BRANDING FINISH TAB ── */}
            {activeTab === "method" && (
              <div className="space-y-2">
                {BRANDING_METHODS.map(({ id, label, tag, swatch, Icon }) => {
                  const isSelected = brandingMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleBrandingMethodChange(id)}
                      className={`flex min-h-12 w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                        isSelected
                          ? "border-[#c79a32] bg-[#712125]/35 ring-1 ring-[#c79a32]"
                          : "border-white/10 bg-[#12080a]/70 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/8 text-[#e5bf68]">
                          <Icon className="size-4" />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#fff8eb]">{label}</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f2d58e]">
                            <span
                              className="size-1.5 rounded-full"
                              style={{ backgroundColor: swatch }}
                            />
                            {tag}
                          </span>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#c79a32] text-[#230c0f]">
                          <Check className="size-3.5" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* ── ALIGN & POSITION TAB ── */}
            {activeTab === "align" && (
              <div className="space-y-4">
                <label className="block text-xs font-bold text-[#fff8eb]">Print Zone Snap</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => snapAlignment("center")}
                    className="flex min-h-10.5 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 p-3 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                  >
                    <AlignCenter className="size-4" /> Exact Center
                  </button>
                  <button
                    type="button"
                    onClick={() => snapAlignment("fit")}
                    className="flex min-h-10.5 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 p-3 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                  >
                    <ZoomIn className="size-4" /> Fit Zone
                  </button>
                  <button
                    type="button"
                    onClick={() => snapAlignment("top")}
                    className="flex min-h-10.5 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 p-3 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                  >
                    <ArrowUp className="size-4" /> Upper Plate
                  </button>
                  <button
                    type="button"
                    onClick={() => snapAlignment("bottom")}
                    className="flex min-h-10.5 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 p-3 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                  >
                    <ArrowDown className="size-4" /> Lower Plate
                  </button>
                  <button
                    type="button"
                    onClick={() => snapAlignment("left")}
                    className="min-h-10.5 rounded-xl border border-white/12 bg-white/5 p-3 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                  >
                    Left Side
                  </button>
                  <button
                    type="button"
                    onClick={() => snapAlignment("right")}
                    className="min-h-10.5 rounded-xl border border-white/12 bg-white/5 p-3 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                  >
                    Right Side
                  </button>
                </div>

                {selectedObject && (
                  <div className="space-y-3 rounded-2xl border border-white/12 bg-[#12080a] p-4">
                    <div className="flex items-center justify-between text-xs font-bold text-[#fff8eb]">
                      <span>Selected Layer</span>
                      <button
                        type="button"
                        onClick={removeSelected}
                        className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" /> Remove
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => rotateActiveObject(90)}
                      className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 text-xs font-semibold text-[#fff8eb] hover:bg-white/10"
                    >
                      <RotateCw className="size-4" /> Rotate 90°
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── BULK NAMES TAB ── */}
            {activeTab === "bulk" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#fff8eb]">
                    <Building2 className="size-4 text-[#e5bf68]" />
                    Recipient Roster
                  </label>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-[#e5bf68]">
                    {parsedBulkNames.length} {parsedBulkNames.length === 1 ? "award" : "awards"}
                  </span>
                </div>
                <textarea
                  value={bulkNames}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setBulkNames(nextVal);
                    const nextParsed = nextVal.trim()
                      ? nextVal
                          .split("\n")
                          .map((n) => n.split(",")[0]?.trim() ?? "")
                          .filter(Boolean)
                      : [];
                    onBulkNamesChange?.(nextParsed);
                  }}
                  placeholder={"1 name per line:\nGrace Wanjiku\nBrian Ochieng\nAmina Mohamed"}
                  rows={8}
                  className="w-full resize-none rounded-xl border border-white/15 bg-[#12080a] p-3 font-mono text-xs leading-relaxed text-[#fff8eb] placeholder:text-[#fff8eb]/40 outline-none focus:border-[#c79a32]"
                />
              </div>
            )}
          </div>

          {saveError && (
            <div className="border-t border-red-500/30 bg-red-500/20 px-4 py-2.5 text-center text-xs text-red-200">
              {saveError}
            </div>
          )}

          {inspectorFooter ? (
            <div
              className={`shrink-0 border-t border-white/10 bg-[#12080a] p-3.5 md:p-4 ${
                mode === "embedded"
                  ? "sticky bottom-0 z-30 rounded-b-3xl md:static md:rounded-none"
                  : ""
              }`}
            >
              {inspectorFooter}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );

  return mode === "modal" ? createPortal(studioShell, document.body) : studioShell;
}

import type { EquipmentCard, ProtagonistKey, VisitorType } from "../types";
import { spriteAssets } from "../data/spriteAssets";

type WolfSpriteProps = {
  equippedClasses: string[];
  customLayers?: EquipmentCard[];
  mood?: "hopeful" | "working" | "worried";
  speaking?: boolean;
  protagonist?: ProtagonistKey;
  ariaLabel?: string;
};

export function WolfSprite({
  equippedClasses,
  customLayers = [],
  mood = "hopeful",
  speaking = false,
  protagonist = "wolf",
  ariaLabel = "主角"
}: WolfSpriteProps) {
  const hasSuit = equippedClasses.includes("gear-suit-navy");
  const hasPharmacistCoat = equippedClasses.includes("gear-pharmacist-coat");
  const accessoryMap = {
    "gear-headset": "headset",
    "gear-glasses": "glasses",
    "gear-scarf": "scarf",
    "gear-badge": "badge",
    "gear-notebook": "notebook",
    "gear-bowtie": "bowtie",
    "gear-custom-coat-blue": "suitNavy",
    "gear-custom-coat-red": "suitNavy",
    "gear-custom-coat-gold": "suitNavy",
    "gear-custom-coat-green": "suitNavy",
    "gear-custom-coat-purple": "suitNavy",
    "gear-custom-coat-dark": "suitNavy",
    "gear-custom-coat-cream": "suitNavy",
    "gear-custom-scarf-blue": "scarf",
    "gear-custom-scarf-red": "scarf",
    "gear-custom-scarf-gold": "scarf",
    "gear-custom-scarf-green": "scarf",
    "gear-custom-scarf-purple": "scarf",
    "gear-custom-scarf-dark": "scarf",
    "gear-custom-scarf-cream": "scarf",
    "gear-custom-headset-blue": "headset",
    "gear-custom-headset-red": "headset",
    "gear-custom-headset-gold": "headset",
    "gear-custom-headset-green": "headset",
    "gear-custom-headset-purple": "headset",
    "gear-custom-headset-dark": "headset",
    "gear-custom-headset-cream": "headset",
    "gear-custom-glasses-blue": "glasses",
    "gear-custom-glasses-red": "glasses",
    "gear-custom-glasses-gold": "glasses",
    "gear-custom-glasses-green": "glasses",
    "gear-custom-glasses-purple": "glasses",
    "gear-custom-glasses-dark": "glasses",
    "gear-custom-glasses-cream": "glasses",
    "gear-custom-badge-blue": "badge",
    "gear-custom-badge-red": "badge",
    "gear-custom-badge-gold": "badge",
    "gear-custom-badge-green": "badge",
    "gear-custom-badge-purple": "badge",
    "gear-custom-badge-dark": "badge",
    "gear-custom-badge-cream": "badge",
    "gear-custom-bowtie-blue": "bowtie",
    "gear-custom-bowtie-red": "bowtie",
    "gear-custom-bowtie-gold": "bowtie",
    "gear-custom-bowtie-green": "bowtie",
    "gear-custom-bowtie-purple": "bowtie",
    "gear-custom-bowtie-dark": "bowtie",
    "gear-custom-bowtie-cream": "bowtie",
    "gear-custom-notebook-blue": "notebook",
    "gear-custom-notebook-red": "notebook",
    "gear-custom-notebook-gold": "notebook",
    "gear-custom-notebook-green": "notebook",
    "gear-custom-notebook-purple": "notebook",
    "gear-custom-notebook-dark": "notebook",
    "gear-custom-notebook-cream": "notebook",
    "gear-notes": "notes"
  } as const;
  const generatedVisualClasses = new Set(customLayers.filter((item) => item.customImageUrl).map((item) => item.visualClass));
  const accessories = equippedClasses
    .filter((item) => !generatedVisualClasses.has(item))
    .map((item) => accessoryMap[item as keyof typeof accessoryMap])
    .filter(Boolean) as Array<keyof typeof spriteAssets.accessories>;

  const baseSrc =
    protagonist === "witch"
      ? hasPharmacistCoat
        ? spriteAssets.witch.pharmacist
        : spriteAssets.witch.casual
      : hasSuit
        ? spriteAssets.wolf.suitNavy
        : spriteAssets.wolf.casual;

  return (
    <div
      className={["wolf-sprite", `protagonist-${protagonist}`, mood, speaking ? "speaking" : "", ...equippedClasses].filter(Boolean).join(" ")}
      data-gear="base"
      aria-label={ariaLabel}
    >
      <span className="wolf-shadow" />
      <img alt="" className="wolf-base-img" src={baseSrc} />
      {speaking ? (
        <>
          <span className="wolf-call-ring one" />
          <span className="wolf-call-ring two" />
        </>
      ) : null}
      {accessories.map((item) => (
        <img
          alt=""
          className={`accessory-layer accessory-${item}`}
          key={item}
          src={spriteAssets.accessories[item]}
        />
      ))}
      {customLayers
        .filter((item) => item.customImageUrl)
        .map((item) => (
          <img
            alt=""
            className={`custom-accessory-layer custom-placement-${item.customPlacement || "torso"}`}
            key={item.id}
            src={item.customImageUrl}
            title={item.name}
          />
        ))}
      {equippedClasses.includes("gear-notes") ? (
        <>
          <div className="gear-piece note one" />
          <div className="gear-piece note two" />
        </>
      ) : null}
    </div>
  );
}

export function VisitorSprite({ visitor }: { visitor: VisitorType }) {
  const src = spriteAssets.visitors[visitor.className as keyof typeof spriteAssets.visitors];

  return (
    <div className={`visitor-sprite ${visitor.className}`} aria-hidden="true">
      <span className="visitor-shadow" />
      <img alt="" src={src} />
      <span className="visitor-step left" />
      <span className="visitor-step right" />
    </div>
  );
}

function svgToUrl(svg: string) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const outline = "#25202b";
const fur = "#788792";
const furDark = "#556772";
const blush = "#e8a3a3";
const skin = "#edc6a7";
const blue = "#4f6f9f";
const green = "#78a86b";
const gold = "#efc45b";
const paper = "#fff2cf";

function wolfSvg(variant: "base" | "headset" | "glasses" | "softVoice") {
  const headset =
    variant === "headset"
      ? `<rect x="18" y="37" width="7" height="18" fill="${blue}"/><rect x="71" y="37" width="7" height="18" fill="${blue}"/><path d="M24 36 H72 V31 H24 Z" fill="${outline}"/><rect x="25" y="34" width="46" height="4" fill="${blue}"/>`
      : "";
  const glasses =
    variant === "glasses"
      ? `<rect x="30" y="47" width="14" height="10" fill="none" stroke="${outline}" stroke-width="3"/><rect x="52" y="47" width="14" height="10" fill="none" stroke="${outline}" stroke-width="3"/><rect x="44" y="51" width="8" height="3" fill="${outline}"/>`
      : "";
  const notes =
    variant === "softVoice"
      ? `<rect x="16" y="26" width="4" height="14" fill="${blue}"/><rect x="20" y="24" width="9" height="4" fill="${blue}"/><rect x="76" y="34" width="4" height="13" fill="${blue}"/><rect x="80" y="32" width="8" height="4" fill="${blue}"/><rect x="11" y="65" width="14" height="6" fill="${paper}" stroke="${outline}" stroke-width="2"/>`
      : "";
  return svgToUrl(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 128" shape-rendering="crispEdges">
    <rect width="96" height="128" fill="none"/>
    <rect x="26" y="12" width="16" height="28" fill="${outline}"/><rect x="30" y="16" width="10" height="20" fill="${fur}"/><rect x="32" y="23" width="5" height="8" fill="#b58a92"/>
    <rect x="58" y="12" width="16" height="28" fill="${outline}"/><rect x="60" y="16" width="10" height="20" fill="${fur}"/><rect x="63" y="23" width="5" height="8" fill="#b58a92"/>
    <rect x="22" y="32" width="56" height="56" fill="${outline}"/>
    <rect x="26" y="36" width="48" height="48" fill="${fur}"/>
    <rect x="26" y="65" width="48" height="19" fill="${furDark}"/>
    <rect x="34" y="47" width="7" height="9" fill="${outline}"/><rect x="57" y="47" width="7" height="9" fill="${outline}"/>
    <rect x="38" y="50" width="3" height="3" fill="#e8fff6"/><rect x="61" y="50" width="3" height="3" fill="#e8fff6"/>
    <rect x="29" y="60" width="7" height="5" fill="${blush}"/><rect x="65" y="60" width="7" height="5" fill="${blush}"/>
    <rect x="39" y="60" width="20" height="17" fill="${outline}"/><rect x="42" y="63" width="14" height="11" fill="#cbb9a6"/>
    <rect x="47" y="65" width="5" height="4" fill="${outline}"/>
    <rect x="43" y="75" width="5" height="8" fill="#fff8ea"/><rect x="52" y="75" width="5" height="8" fill="#fff8ea"/>
    <rect x="34" y="88" width="34" height="38" fill="${outline}"/><rect x="38" y="92" width="26" height="30" fill="${blue}"/>
    <rect x="41" y="94" width="20" height="9" fill="#9bd4ff"/><rect x="45" y="105" width="12" height="10" fill="${paper}"/>
    <rect x="32" y="98" width="8" height="20" fill="${outline}"/><rect x="64" y="98" width="8" height="20" fill="${outline}"/>
    <rect x="44" y="122" width="6" height="6" fill="${outline}"/><rect x="56" y="122" width="6" height="6" fill="${outline}"/>
    ${headset}${glasses}${notes}
  </svg>`);
}

function visitorSvg(kind: "rabbit" | "squirrel" | "hedgehog" | "deer" | "crow") {
  const palettes = {
    rabbit: ["#ead7cf", "#cfae9d", "#f1b6b6"],
    squirrel: ["#c87f3e", "#8d4e2c", "#f0b35f"],
    hedgehog: ["#a9816b", "#6f4f43", "#d0a385"],
    deer: ["#d6a265", "#8b5b35", "#f3d297"],
    crow: ["#3f3e4c", "#262331", "#efc45b"]
  }[kind];
  const ears =
    kind === "rabbit"
      ? `<rect x="20" y="6" width="8" height="28" fill="${outline}"/><rect x="22" y="9" width="4" height="22" fill="${palettes[0]}"/><rect x="48" y="6" width="8" height="28" fill="${outline}"/><rect x="50" y="9" width="4" height="22" fill="${palettes[0]}"/>`
      : `<rect x="18" y="17" width="11" height="13" fill="${outline}"/><rect x="51" y="17" width="11" height="13" fill="${outline}"/>`;
  const extra =
    kind === "hedgehog"
      ? `<rect x="17" y="27" width="46" height="6" fill="${outline}"/><rect x="21" y="21" width="5" height="8" fill="${outline}"/><rect x="31" y="21" width="5" height="8" fill="${outline}"/><rect x="41" y="21" width="5" height="8" fill="${outline}"/><rect x="51" y="21" width="5" height="8" fill="${outline}"/>`
      : kind === "crow"
      ? `<rect x="60" y="48" width="10" height="7" fill="${outline}"/><rect x="62" y="49" width="8" height="4" fill="${gold}"/>`
      : kind === "squirrel"
      ? `<rect x="58" y="70" width="15" height="22" fill="${outline}"/><rect x="60" y="72" width="10" height="16" fill="${palettes[0]}"/>`
      : "";
  return svgToUrl(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 104" shape-rendering="crispEdges">
    <rect width="80" height="104" fill="none"/>
    ${ears}
    <rect x="18" y="28" width="44" height="42" fill="${outline}"/>
    <rect x="22" y="32" width="36" height="34" fill="${palettes[0]}"/>
    <rect x="28" y="44" width="6" height="7" fill="${outline}"/><rect x="47" y="44" width="6" height="7" fill="${outline}"/>
    <rect x="30" y="47" width="2" height="2" fill="#eafff2"/><rect x="49" y="47" width="2" height="2" fill="#eafff2"/>
    <rect x="32" y="58" width="16" height="4" fill="${outline}"/>
    <rect x="26" y="70" width="34" height="28" fill="${outline}"/>
    <rect x="30" y="73" width="26" height="22" fill="${kind === "crow" ? palettes[1] : blue}"/>
    <rect x="30" y="76" width="26" height="5" fill="${kind === "crow" ? "#555466" : "#8bc8ff"}"/>
    ${extra}
  </svg>`);
}

function iconSvg(
  kind:
    | "sms"
    | "gift"
    | "board"
    | "headset"
    | "glasses"
    | "voice"
    | "tea"
    | "dissolver"
    | "scarf"
    | "badge"
    | "bowtie"
    | "notebook"
    | "outfit"
) {
  const inner = {
    sms: `<rect x="18" y="25" width="44" height="30" fill="${paper}" stroke="${outline}" stroke-width="4"/><path d="M20 27 L40 43 L60 27" fill="none" stroke="${outline}" stroke-width="4"/>`,
    gift: `<rect x="20" y="35" width="42" height="28" fill="#e9a85d" stroke="${outline}" stroke-width="4"/><rect x="36" y="28" width="10" height="35" fill="${gold}"/><rect x="28" y="24" width="12" height="12" fill="#e96f65" stroke="${outline}" stroke-width="3"/><rect x="44" y="24" width="12" height="12" fill="#e96f65" stroke="${outline}" stroke-width="3"/>`,
    board: `<rect x="16" y="18" width="50" height="42" fill="#a86d42" stroke="${outline}" stroke-width="4"/><rect x="23" y="25" width="34" height="22" fill="${paper}"/><rect x="28" y="31" width="22" height="4" fill="${outline}"/><rect x="30" y="38" width="16" height="4" fill="${outline}"/>`,
    headset: `<rect x="20" y="32" width="10" height="22" fill="${blue}" stroke="${outline}" stroke-width="4"/><rect x="54" y="32" width="10" height="22" fill="${blue}" stroke="${outline}" stroke-width="4"/><path d="M27 34 V24 H57 V34" fill="none" stroke="${outline}" stroke-width="5"/>`,
    glasses: `<rect x="17" y="30" width="20" height="18" fill="none" stroke="${outline}" stroke-width="5"/><rect x="45" y="30" width="20" height="18" fill="none" stroke="${outline}" stroke-width="5"/><rect x="37" y="38" width="8" height="4" fill="${outline}"/>`,
    voice: `<rect x="25" y="22" width="5" height="40" fill="${blue}"/><rect x="30" y="22" width="22" height="6" fill="${blue}"/><rect x="50" y="30" width="5" height="30" fill="${gold}"/><rect x="55" y="30" width="14" height="5" fill="${gold}"/>`,
    scarf: `<rect x="14" y="35" width="52" height="14" fill="#d75f55" stroke="${outline}" stroke-width="4"/><rect x="44" y="45" width="16" height="26" fill="#d75f55" stroke="${outline}" stroke-width="4"/><rect x="23" y="39" width="10" height="5" fill="${gold}"/><rect x="47" y="53" width="6" height="10" fill="${gold}"/>`,
    badge: `<rect x="28" y="15" width="26" height="38" fill="${gold}" stroke="${outline}" stroke-width="4"/><rect x="34" y="23" width="14" height="14" fill="${paper}" stroke="${outline}" stroke-width="3"/><rect x="24" y="50" width="14" height="18" fill="#4f6f9f" stroke="${outline}" stroke-width="3"/><rect x="44" y="50" width="14" height="18" fill="#4f6f9f" stroke="${outline}" stroke-width="3"/>`,
    bowtie: `<rect x="17" y="31" width="20" height="17" fill="#d75f55" stroke="${outline}" stroke-width="4"/><rect x="46" y="31" width="20" height="17" fill="#d75f55" stroke="${outline}" stroke-width="4"/><rect x="36" y="34" width="11" height="12" fill="${gold}" stroke="${outline}" stroke-width="3"/>`,
    notebook: `<rect x="20" y="15" width="38" height="50" fill="#5c78a7" stroke="${outline}" stroke-width="4"/><rect x="27" y="24" width="21" height="4" fill="${paper}"/><rect x="27" y="35" width="18" height="4" fill="${paper}"/><rect x="54" y="28" width="7" height="34" fill="${gold}" stroke="${outline}" stroke-width="3"/>`,
    outfit: `<rect x="25" y="18" width="30" height="14" fill="#2f4d87" stroke="${outline}" stroke-width="4"/><rect x="18" y="30" width="44" height="42" fill="#2f4d87" stroke="${outline}" stroke-width="4"/><rect x="36" y="28" width="9" height="42" fill="${paper}"/><rect x="31" y="35" width="8" height="7" fill="${gold}"/><rect x="45" y="35" width="8" height="7" fill="${gold}"/>`,
    tea: `<rect x="20" y="34" width="36" height="22" fill="${paper}" stroke="${outline}" stroke-width="4"/><rect x="54" y="40" width="10" height="10" fill="none" stroke="${outline}" stroke-width="4"/><rect x="28" y="24" width="5" height="9" fill="${green}"/><rect x="39" y="20" width="5" height="12" fill="${green}"/>`,
    dissolver: `<rect x="30" y="18" width="22" height="44" fill="#aee3ff" stroke="${outline}" stroke-width="4"/><rect x="34" y="12" width="14" height="10" fill="${paper}" stroke="${outline}" stroke-width="3"/><rect x="26" y="42" width="8" height="8" fill="${gold}"/><rect x="54" y="32" width="7" height="7" fill="${gold}"/>`
  }[kind];
  return svgToUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" shape-rendering="crispEdges"><rect width="80" height="80" fill="none"/>${inner}</svg>`);
}

export const spriteAssets = {
  wolf: {
    base: "/assets/sprites/wolf-base.png",
    casual: "/assets/sprites/wolf-casual.png",
    suitNavy: "/assets/sprites/wolf-suit-navy.png",
    headset: "/assets/sprites/wolf-base.png",
    glasses: "/assets/sprites/wolf-base.png",
    scarf: "/assets/sprites/wolf-base.png",
    badge: "/assets/sprites/wolf-base.png",
    notebook: "/assets/sprites/wolf-base.png",
    bowtie: "/assets/sprites/wolf-base.png",
    tea: "/assets/sprites/wolf-base.png",
    softVoice: "/assets/sprites/wolf-base.png",
    hired: "/assets/sprites/wolf-hired.png"
  },
  witch: {
    casual: "/assets/sprites/witch-casual.png",
    pharmacist: "/assets/sprites/witch-pharmacist.png",
    hired: "/assets/sprites/witch-hired.png"
  },
  staff: {
    shibaFrontdesk: "/assets/sprites/shiba-frontdesk.png"
  },
  effects: {
    angerFlame: "/assets/sprites/anger-flame.png"
  },
  ui: {
    forestPhone: "/assets/sprites/ui-forest-phone.svg"
  },
  gifts: {
    moonBell: "/assets/sprites/gift-moon-bell.svg",
    chestnutCake: "/assets/sprites/gift-chestnut-cake.svg",
    proofNotebook: "/assets/sprites/gift-proof-notebook.svg",
    herbTea: "/assets/sprites/gift-herb-tea.svg",
    shellCream: "/assets/sprites/gift-shell-cream.svg",
    blackCatBookmark: "/assets/sprites/gift-black-cat-bookmark.svg"
  },
  accessories: {
    headset: "/assets/sprites/accessory-headset.png",
    glasses: "/assets/sprites/accessory-glasses.png",
    scarf: "/assets/sprites/accessory-scarf.png",
    badge: "/assets/sprites/accessory-badge.png",
    notebook: "/assets/sprites/accessory-notebook.png",
    bowtie: "/assets/sprites/accessory-bowtie.png",
    suitNavy: "/assets/sprites/accessory-suit-navy.png",
    pharmacistCoat: "/assets/sprites/accessory-pharmacist-coat.svg",
    notes: "/assets/sprites/accessory-notes.png"
  },
  visitors: {
    rabbit: "/assets/sprites/rabbit-mom.png",
    squirrel: "/assets/sprites/squirrel-courier.png",
    hedgehog: "/assets/sprites/hedgehog-complainant.png",
    deer: "/assets/sprites/deer-student.png",
    crow: "/assets/sprites/crow-critic.png",
    owl: "/assets/sprites/owl-librarian.png",
    fox: "/assets/sprites/fox-parent.png",
    badger: "/assets/sprites/badger-inspector.png",
    turtle: "/assets/sprites/turtle-elder.png",
    raccoon: "/assets/sprites/raccoon-shopkeeper.png",
    goat: "/assets/sprites/goat-gardener.png",
    mole: "/assets/sprites/mole-technician.png",
    panda: "/assets/sprites/panda-trainee.png",
    frogPatient: "/assets/sprites/frog-patient.png",
    snailPatient: "/assets/sprites/snail-patient.png",
    batPatient: "/assets/sprites/bat-patient.png",
    bearCubPatient: "/assets/sprites/bear-cub-patient.png",
    woodpeckerPatient: "/assets/sprites/woodpecker-patient.png",
    fieldMousePatient: "/assets/sprites/field-mouse-patient.png",
    rabbitChildPatient: "/assets/sprites/rabbit-child-patient.png",
    ravenApprenticePatient: "/assets/sprites/raven-apprentice-patient.png"
  },
  icons: {
    early_sms: iconSvg("sms"),
    ai_sms: iconSvg("sms"),
    gift_basket: iconSvg("gift"),
    bulletin_board: iconSvg("board"),
    ai_bulletin: iconSvg("board"),
    ai_flyer: iconSvg("sms"),
    headset: iconSvg("headset"),
    round_glasses: iconSvg("glasses"),
    warm_scarf: iconSvg("scarf"),
    service_badge: iconSvg("badge"),
    polite_bowtie: iconSvg("bowtie"),
    quick_notebook: iconSvg("notebook"),
    suit_navy: iconSvg("outfit"),
    soft_voice: iconSvg("voice"),
    tea: iconSvg("tea"),
    dissolver: iconSvg("dissolver")
  }
};

export interface AgentAppearance {
  shirt: string
  pants: string
  accent: string
}

export const TEAM_APPEARANCES: Record<string, AgentAppearance> = {
  barista: {
    shirt: '#f3efe6',
    pants: '#23272e',
    accent: '#d4a656',
  },
  cleaner: {
    shirt: '#2a9d8f',
    pants: '#2b3440',
    accent: '#f6c945',
  },
  guard: {
    shirt: '#eef1f4',
    pants: '#1b2a41',
    accent: '#d4a656',
  },
  shopkeeper: {
    shirt: '#f6c945',
    pants: '#2a3038',
    accent: '#c2382b',
  },
  orchestrator: {
    shirt: '#175940',
    pants: '#1e293b',
    accent: '#d4a656',
  },
  'room-video': {
    shirt: '#c2410c',
    pants: '#1f2937',
    accent: '#fb923c',
  },
  'room-3d-uiux': {
    shirt: '#2563eb',
    pants: '#283446',
    accent: '#60a5fa',
  },
  'room-dokumen': {
    shirt: '#b45309',
    pants: '#1e293b',
    accent: '#fbbf24',
  },
  'room-software-iot': {
    shirt: '#0369a1',
    pants: '#1e293b',
    accent: '#38bdf8',
  },
  'room-research': {
    shirt: '#0f766e',
    pants: '#273240',
    accent: '#2dd4bf',
  },
  'room-supervisor': {
    shirt: '#4f46e5',
    pants: '#262b40',
    accent: '#a5b4fc',
  },
  'room-file-manager': {
    shirt: '#475569',
    pants: '#1e293b',
    accent: '#94a3b8',
  },
  'room-release': {
    shirt: '#047857',
    pants: '#1f2937',
    accent: '#34d399',
  },
  'room-security': {
    shirt: '#b91c1c',
    pants: '#18181b',
    accent: '#fca5a5',
  },
  'room-audio': {
    shirt: '#a21caf',
    pants: '#2a2230',
    accent: '#f0abfc',
  },
  'room-backend': {
    shirt: '#0e7490',
    pants: '#1f2937',
    accent: '#67e8f9',
  },
  'room-openmotion': {
    shirt: '#e11d48',
    pants: '#262b36',
    accent: '#fda4af',
  },
  'room-riset-akademik': {
    shirt: '#4d7c0f',
    pants: '#3a3327',
    accent: '#bef264',
  },
  'room-windows-ops': {
    shirt: '#0284c7',
    pants: '#1e293b',
    accent: '#7dd3fc',
  },
  'room-minecraft': {
    shirt: '#5b8c2a',
    pants: '#3b2f25',
    accent: '#8b5e3c',
  },
}

type HairStyle = 'side-part' | 'crop' | 'quiff' | 'bob' | 'bun' | 'long' | 'curly' | 'hijab'
type Outfit = 'suit' | 'shirt' | 'hoodie' | 'polo' | 'vest' | 'cardigan'

export interface PersonalLook {
  hairStyle: HairStyle
  hair: string
  skin: string
  outfit: Outfit
  /** Slighter build and softer features; follows from the hairstyle when left out */
  feminine?: boolean
  iris?: string
  /** Colour of rubber gloves */
  gloves?: string
  glasses?: boolean
  headset?: boolean
  beard?: boolean
  /** Colour of a cafe apron worn over the outfit */
  apron?: string
  /** Soft cap, or a stiff peaked one that comes with a uniform */
  cap?: string
  /** Badge, shoulder straps, and a radio cord instead of the ID card */
  uniform?: boolean
}

/** Everyone gets their own silhouette, so agents can be told apart without reading the name tag. */
export const PERSONAL_LOOKS: readonly PersonalLook[] = [
  { hairStyle: 'side-part', hair: '#1a1d22', skin: '#d9a17c', outfit: 'suit' },
  { hairStyle: 'crop', hair: '#17181c', skin: '#b9805a', outfit: 'vest', glasses: true },
  { hairStyle: 'quiff', hair: '#2b1e16', skin: '#dca985', outfit: 'hoodie', headset: true },
  { hairStyle: 'bob', hair: '#3a2417', skin: '#ecc3a0', outfit: 'cardigan' },
  { hairStyle: 'hijab', hair: '#d8c3a5', skin: '#e3b08c', outfit: 'cardigan', glasses: true },
  { hairStyle: 'curly', hair: '#241a16', skin: '#c08a63', outfit: 'hoodie' },
  { hairStyle: 'crop', hair: '#1c1b1f', skin: '#d39b76', outfit: 'polo', headset: true, beard: true },
  { hairStyle: 'long', hair: '#4a2c18', skin: '#eec6aa', outfit: 'shirt' },
  { hairStyle: 'bun', hair: '#2a1c17', skin: '#d9a17c', outfit: 'shirt', glasses: true },
  { hairStyle: 'side-part', hair: '#3a2417', skin: '#c9946e', outfit: 'vest' },
  { hairStyle: 'quiff', hair: '#1e1a1a', skin: '#e2b294', outfit: 'polo' },
  { hairStyle: 'crop', hair: '#141518', skin: '#a9714c', outfit: 'suit', beard: true },
  { hairStyle: 'hijab', hair: '#3f4a78', skin: '#e8bd9b', outfit: 'suit' },
  { hairStyle: 'long', hair: '#1f1a1c', skin: '#d8a27d', outfit: 'cardigan', headset: true },
  { hairStyle: 'curly', hair: '#15161a', skin: '#b07a55', outfit: 'shirt', glasses: true, beard: true },
  { hairStyle: 'quiff', hair: '#5a3a22', skin: '#e6b792', outfit: 'hoodie' },
  { hairStyle: 'bob', hair: '#20181a', skin: '#e2b08c', outfit: 'vest', glasses: true },
  { hairStyle: 'side-part', hair: '#24211f', skin: '#c58f68', outfit: 'polo' },
  { hairStyle: 'crop', hair: '#3b2416', skin: '#dba67f', outfit: 'hoodie', headset: true },
]

const FEMININE_HAIR: readonly HairStyle[] = ['bob', 'bun', 'long', 'hijab']

export function isFeminine({ feminine, hairStyle }: PersonalLook): boolean {
  return feminine ?? FEMININE_HAIR.includes(hairStyle)
}

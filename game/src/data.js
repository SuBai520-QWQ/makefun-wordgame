export const ROUND_LENGTH = 5;

// A small, friendly offline lexicon keeps every move instant and makes the suggested
// words useful instead of relying on a network dictionary.
export const WORDS = [
  'ABLE','ACE','AIM','AIR','ALOE','ARCH','AREA','ARISE','ART','ASH','AXE',
  'BAKE','BAND','BARK','BARN','BATH','BEAM','BEAN','BEAR','BEND','BIKE','BIRD','BLOOM','BLUE','BONE','BOOK','BRAVE','BREAD','BRIDGE','BROWN','BUD','BURN',
  'CAFE','CALM','CAMP','CAPE','CARD','CARE','CART','CAVE','CHAI','CHARM','CHAT','CHIME','CHORD','CLOUD','COAST','COLD','CONE','CORE','COVE','CRANE','CROWN','CUBE',
  'DAWN','DEAL','DEEP','DEER','DREAM','DRIFT','DRUM','DUNE','DUSK',
  'EASE','ECHO','EDGE','ELM','EMBER','EMOTE','END','ENTER','ERODE','EYE',
  'FADE','FAIR','FALL','FARM','FEEL','FENCE','FERN','FIRE','FISH','FLAME','FOLD','FOUR','FRESH','FROST','FUEL',
  'GALE','GAME','GLOW','GOLD','GRACE','GRAPE','GRASS','GRAY','GREEN','GRIN','GROVE','GROW','GUARD',
  'HARBOR','HARP','HAZE','HEAL','HEART','HEAT','HELP','HIVE','HOME','HOPE','HUSH',
  'IDEA','INK','IRIS','ISLE',
  'JADE','JAZZ','JUMP',
  'KIND','KING','KITE','KNOT',
  'LACE','LAKE','LAMP','LAND','LANE','LAVA','LEAF','LEMON','LENS','LIGHT','LILY','LINE','LINK','LION','LOOM','LOVE','LUCK',
  'MAZE','MEAL','MEET','MINT','MOON','MOSS','MUSE',
  'NAME','NEST','NIGHT','NOTE','NOVA','NURSE',
  'OAK','OASIS','OCEAN','ODD','OLIVE','OPEN','ORBIT','ORCHID','ORIGAMI','OVEN',
  'PAGE','PAINT','PEAR','PEARL','PEEL','PINE','PLACE','PLAIN','PLUM','POEM','POISE','POND','PORT','PRISM','PROUD','PURE',
  'QUICK','QUIET','QUILT',
  'RACE','RAIN','RARE','READ','REED','REST','RING','RISE','RIVER','ROAD','ROAM','ROSE','ROUTE','RUNE',
  'SAGE','SAND','SCARF','SEED','SHARE','SHINE','SHOE','SHORE','SILK','SING','SKY','SLATE','SMILE','SNOW','SOFT','SONG','SOUL','SPARK','SPELL','SPICE','STAGE','STAR','STEM','STEP','STONE','STORM','SUN','SWAN',
  'TIDE','TIGER','TIME','TINT','TOAST','TONE','TOUCH','TRACE','TRAIL','TRAIN','TREE','TRUST','TUNE','TURN',
  'ULTRA','UNITE','URBAN',
  'VALE','VAST','VEIL','VINE','VIOLET','VOICE',
  'WARM','WAVE','WAX','WHEEL','WILD','WIND','WING','WISH','WOOD','WORD','WOVEN',
  'XENON',
  'YARN','YEAR','YELL','YOGA',
  'ZERO','ZEST','ZINC','ZONE'
];

export const INITIAL_LETTERS = [...'AEILNORST'];
// A designed, repeatable supply. The next two tiles are visible during play,
// so players can plan a bridge rather than depend on a lucky draw.
export const LETTER_BAG = [...'SEEDAWDWAEIORSTLUN'];

export const HOW_TO_PLAY = [
  { label: '1', title: 'Spend the loom', text: 'Weave five different words, 3–9 letters each, using your tiles. Your first word saves its last letter.' },
  { label: '2', title: 'Keep a kinship', text: 'Every next word must share a letter with the last. Save one tile of each distinct shared letter; spend the rest.' },
  { label: '3', title: 'Make it bloom', text: 'Draw two new tiles after each word. Reach five words to bloom; if no word fits, your round ends with the chain you made.' }
];

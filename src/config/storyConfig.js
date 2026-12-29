import polaroidBlossom from '../assets/images/museum_blossom_walk_1798198424236.jpg';
import polaroidCafe from '../assets/images/museum_cozy_cafe_1798198422210.jpg';
import polaroidLanterns from '../assets/images/museum_floating_lanterns_1798198426017.jpg';
import polaroidGolden from '../assets/images/museum_golden_hour_1798198422096.jpg';
import polaroidLavender from '../assets/images/museum_lavender_picnic_1798198423546.jpg';
import polaroidSparklers from '../assets/images/museum_sparklers_night_1798198423927.jpg';
import guideAvatarImg from '../assets/images/guide_avatar_1798196561312.jpg';
import { CITY_META_BY_ID, TEST_TOWN_CONFIG } from './cities/index.js';

export const GUIDE_AVATAR_SRC = guideAvatarImg;

export const GAME_STATES = {
  TITLE: 'TITLE',
  INTRO_STORYBOOK: 'INTRO_STORYBOOK',
  MAP_INTRO: 'MAP_INTRO',
  CLOUD_TRANSITION: 'CLOUD_TRANSITION',
  PLAYING: 'PLAYING',
  DIALOGUE: 'DIALOGUE',
  TICKET_COUNTER: 'TICKET_COUNTER',
  COW_RAGE_CUTSCENE: 'COW_RAGE_CUTSCENE',
  SAROVAR_FISH: 'SAROVAR_FISH',
  TEMPLE_PRAYER: 'TEMPLE_PRAYER',
  PARK_RIDE: 'PARK_RIDE',
  FOOTBALL_MATCH: 'FOOTBALL_MATCH',
  BOAT_RIDE: 'BOAT_RIDE',
  BENCH_EAT: 'BENCH_EAT',
  PHOTO_MODE: 'PHOTO_MODE',
  TRAIN_BOARDING: 'TRAIN_BOARDING',
  MAP_TRAVEL: 'MAP_TRAVEL',
  FINALE_EXCUSES: 'FINALE_EXCUSES',
  FINALE_HUG: 'FINALE_HUG',
  FINALE_CAKE_BLOW: 'FINALE_CAKE_BLOW',
  FINALE_CAKE_CUT: 'FINALE_CAKE_CUT',
  FINALE_SCRAPBOOK: 'FINALE_SCRAPBOOK',
};

export const EATING_REACTIONS = {
  chai_poha: {
    biteStyle: 'spoon',
    title: 'Kulhad Masala Chai & Indori Poha',
    lines: [
      { mood: 'Warm & Cozy', text: '“Mmm! Steaming fluffy poha with tangy nimbu and crispy Ratlami sev… pure Betma morning magic!”' },
      { mood: 'Aromatic!', text: '“Ooh, that cardamom-ginger kulhad chai smells so earthy and comforting. One more sip!”' },
      { mood: 'Tasty!', text: '“Roasted peanuts + fresh coriander + lemon zing… best birthday breakfast ever!”' },
    ],
  },
  chaat: {
    biteStyle: 'spoon',
    title: '56 Dukan Chaat',
    lines: [
      { mood: 'Crunch!', text: '“Whoa!! Crispy papdi, sweet tamarind, spicy mint & thick curd bursting all at once!”' },
      { mood: 'Tangy!', text: '“Those ruby pomegranate pearls and extra sev make every spoonful dance!”' },
      { mood: 'Yummm!', text: '“Indore really is the chaat capital… I could sit on this bench all day!”' },
    ],
  },
  malpua: {
    biteStyle: 'spoon',
    title: 'Sarafa Malpua & Rabri',
    lines: [
      { mood: 'Melting!', text: '“Ohhh… warm ghee-kissed malpua soaked in saffron syrup melting right on my tongue!”' },
      { mood: 'Heavenly!', text: '“Thick creamy rabri with crushed pistachio and rose petals… pure royal Sarafa bliss!”' },
      { mood: 'Sweet!', text: '“That caramelized crisp edge with soft center is unreal. Thank you, Jaiuu!”' },
    ],
  },
  jalebi: {
    biteStyle: 'hand',
    title: 'Hot Desi Ghee Jalebi',
    lines: [
      { mood: 'Crispy!', text: '“Crackle!! Still piping hot, golden crispy outside and bursting with saffron chashni!”' },
      { mood: 'Delish!', text: '“Dipping a warm spiral jalebi straight into chilled rabri… absolute Khandwa perfection!”' },
      { mood: 'Sticky Good!', text: '“My fingers are glistening with sugar syrup and I have zero regrets!”' },
    ],
  },
  lassi: {
    biteStyle: 'sip',
    title: 'Kulhad Malai Lassi',
    lines: [
      { mood: 'Chilled!', text: '“Aaaah! So thick, creamy, and ice-cool with a rich blanket of malai on top!”' },
      { mood: 'Refreshing!', text: '“Saffron, pistachio, and a whisper of rose water… instant happy grin!”' },
      { mood: 'Creamy!', text: '“Classic Punjabi kulhad lassi — pretty sure I have a tiny cream mustache right now!”' },
    ],
  },
  espresso: {
    biteStyle: 'sip',
    title: 'Iced Caramel Espresso',
    lines: [
      { mood: 'Bold & Smooth!', text: '“Ooh! Smooth dark roast chilled over crisp ice with a silky caramel swirl!”' },
      { mood: 'Perked Up!', text: '“Just the right sweet-bitter balance—feels like a cozy evening café hug!”' },
      { mood: 'Refreshing!', text: '“Every sip tastes like golden hour in Eastwood Village!”' },
    ],
  },
  pastry: {
    biteStyle: 'hand',
    title: 'Butter Croissant & Berry Pastry',
    lines: [
      { mood: 'Flaky!', text: '“Mmm! Those buttery golden croissant layers are feather-light and shatter softly!”' },
      { mood: 'Fruity!', text: '“Fresh juicy berries and cloud-soft whipped cream between rich sponge cake!”' },
      { mood: 'Delightful!', text: '“Feels like my own private birthday patisserie on this sunny bench!”' },
    ],
  },
  shake: {
    biteStyle: 'sip',
    title: 'Signature Chocolate Shake',
    lines: [
      { mood: 'Rich & Thick!', text: '“Mmm! Velvety dark chocolate topped with pillowy whipped cream and a crisp wafer!”' },
      { mood: 'Birthday Bliss!', text: '“That little maraschino cherry on top makes it feel extra festive!”' },
      { mood: 'Yummm!', text: '“Thick, frosty, chocolaty happiness—what a sweet finale treat!”' },
    ],
  },
};

export const STORY_CONFIG = {
  title: 'Operation: Find Jaiuu!',
  subtitle: 'A Cross-India 3D Birthday Quest from Betma to Eastwood Village',
  heroName: 'Jeetu',
  bestieName: 'Jaiuu',
  avatarImg: guideAvatarImg,

  difficulties: {
    cozy: { id: 'cozy', label: 'Cozy Spicy', hearts: 5, desc: '5 Hearts · Relaxed Exploration' },
    extra: { id: 'extra', label: 'Extra Spicy', hearts: 3, desc: '3 Hearts · Classic Adventure' },
  },

  introPages: [
    {
      title: 'Golden Morning in Betma',
      kicker: 'Page 1 of 3 · Madhya Pradesh',
      text: 'Warm sunbeams spill across Kundeshwar Mahadev Mandir and the cobblestone town square. It is Jeetu’s birthday—and the whole village smells of freshly brewed chai and warm poha.',
      mood: 'morning',
      noteTag: 'Betma, MP',
    },
    {
      title: 'A Cheeky Prank Note',
      kicker: 'Page 2 of 3 · The Birthday Mystery',
      text: 'Pinned right beside her morning plate is a crinkled yellow sticky note scribbled in chaotic handwriting: “HAPPY BIRTHDAY JEETU!! Too slow to catch me. Follow the snacks across India if you dare! — Jaiuu (maybe in Khandwa? lol)”',
      mood: 'prank',
      noteTag: 'Signed: Jaiuu',
    },
    {
      title: 'Mission: Find Jaiuu!',
      kicker: 'Page 3 of 3 · Explore India in 3D',
      text: 'Step out into the open 3D streets—look around freely, explore every courtyard and monument, ride the BDAY EXP railway across India, and track down your chaotic best friend in Eastwood Village!',
      mood: 'mission',
      noteTag: '5 Real Cities',
    },
  ],

  cities: [
    {
      id: 'betma',
      act: 1,
      name: 'Betma',
      region: 'Madhya Pradesh',
      timeLabel: 'Morning Golden Hour',
      mood: 'morning_golden',
      transportType: 'bus',
      layoutStyle: 'malwa_betma_240',
      townRadius: 120,
      bounds: { minX: -120, maxX: 120, minZ: -120, maxZ: 120 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: 0, z: 12 },
      stationPos: { x: 35, z: -18 },
      geo: { lat: 22.69, lon: 74.95 },
      objective: 'Visit Gurudwara Betma Sahib & Town Talab, seek blessings at Talab Shiv Temple, enjoy chai & poha on Bazaar Street, then catch the Indore bus!',
      nextCityId: 'indore',
      landmarks: [
        { type: 'gurudwara_betma', x: -60, z: -55, rotY: 0, pondOffsetZ: 12, width: 44, depth: 36, height: 16, name: 'Gurudwara Betma Sahib' },
        { type: 'langar_hall', x: -60, z: -95, rotY: 0, width: 30, depth: 18, height: 7, name: 'Langar Hall' },
        { type: 'town_talab', x: 65, z: -65, rotY: 0, width: 50, depth: 40, height: 0, name: 'Town Talab' },
        { type: 'betma_mandir', x: 65, z: -30, rotY: 0, width: 14, depth: 14, height: 12, name: 'Talab Shiv Temple' },
        { type: 'bus_stand', x: 35, z: -18, rotY: 0, width: 15, depth: 12, height: 5, name: 'Bus Stand' },
        { type: 'bhoj_pavilion', x: -30, z: -18, rotY: 0, width: 8, depth: 8, height: 4, name: 'Bhoj History Pavilion' },
        { type: 'bazaar_west', x: -14, z: 55, rotY: Math.PI / 2, width: 10, depth: 70, height: 6, name: 'Bazaar West Row' },
        { type: 'bazaar_east', x: 14, z: 55, rotY: -Math.PI / 2, width: 10, depth: 70, height: 6, name: 'Bazaar East Row' },
        { type: 'weekly_haat', x: 55, z: 45, rotY: 0, width: 44, depth: 34, height: 3, name: 'Weekly Haat Ground' },
        { type: 'jain_mandir', x: -45, z: 35, rotY: 0, width: 18, depth: 18, height: 12, name: 'Jain Mandir' },
        { type: 'town_school', x: -70, z: 75, rotY: 0, width: 40, depth: 26, height: 8, name: 'Town School' },
        { type: 'family_plot', x: 90, z: 85, rotY: 0, width: 20, depth: 20, height: 7, name: 'Family House Plot' },
      ],
      npcs: [
        {
          id: 'raju',
          name: 'Raju Chaiwala',
          role: 'Tea Stall Master',
          shopName: 'Bazaar East Row Tea Stall',
          miniGameId: 'chai_pour',
          miniGameLabel: 'Pour Kulhad Chai (15s)',
          x: 7.4,
          z: 28.5,
          rotY: -Math.PI / 2,
          tint: '#b45309',
          turban: '#d97706',
          pantColor: '#f2e8d5',
          apronColor: '#fffaf0',
          hatStyle: 'turban',
          hasMustache: true,
          giftDish: 'chai_poha',
          giftItem: {
            name: 'Kulhad Masala Chai & Steaming Poha',
            buff: 'speed',
            buffDuration: 12,
            bonusCupcakes: 3,
            buffLabel: 'Speed Boost (12s)',
          },
          giftQuote: 'Happy Birthday, Jeetu! Jaiuu woke up extra early and told me to hand you this steaming kulhad chai and Indori poha with extra sev right here on Bazaar Street!',
          dialogue: [
            {
              speaker: 'Raju Chaiwala',
              text: 'Happy Birthday, Jeetu! Arre, Jaiuu just raced past Bhoj Pavilion juggling poha plates toward the Indore highway!',
            },
            {
              speaker: 'Jeetu',
              text: 'Classic Jaiuu! Where should I check in Betma first?',
            },
            {
              speaker: 'Raju Chaiwala',
              text: 'Visit Gurudwara Betma Sahib west, say hello at Talab Shiv Temple east, meet the spotted cow by the Haat lane, then hop on the Indore bus!',
            },
          ],
        },
        {
          id: 'jeetu_cow',
          name: 'Jeetu the Cow',
          role: 'Soon-to-be Loyal Sidekick',
          x: 26.5,
          z: 18.5,
          rotY: Math.atan2(-26.5, -18.5),
          isCow: true,
          triggersRageCutscene: true,
          dialogue: [
            { speaker: 'Jeetu', text: 'Aww, cute cow! What’s your name?' },
            { speaker: 'Cow', text: 'I am Jeetu.' },
            { speaker: 'Jeetu', text: 'WAIT—why is your name Jeetu?!' },
            { speaker: 'Cow', text: 'Jaiuu named me this. He said I have the same dramatic glare when snacks are late.' },
          ],
          postCutsceneLine: 'MOOO! Red headband secured. Press Dash anytime and I will stampede right through treasure chests for you!',
        },
      ],
      hazards: [
        { id: 'betma_tnt_1', type: 'tnt', x: -24, z: 18 },
        { id: 'betma_tnt_2', type: 'tnt', x: 24, z: -28 },
      ],
      chests: [
        { id: 'betma_chest_1', kind: 'ornate', x: -30, z: -10, reward: 'Bhoj Copper Charm', bonusCupcakes: 3 },
        { id: 'betma_chest_2', kind: 'gilded', x: 42, z: -32, reward: 'Cow Bell Charm', bonusCupcakes: 5 },
      ],
      cupcakePts: [
        [0, 18], [0, 30], [0, 44], [0, 58], [-16, 0], [-30, 0], [16, 0], [32, 0], [44, -22], [58, -38],
      ],
      stickyNotes: [
        { id: 'note_betma_1', x: -26, z: -24, tag: 'Betma · Bhoj Pavilion', text: '“Note #1: If you find a very dramatic spotted cow by the Haat lane… do NOT blame me for her name. Happy Birthday!! — Jaiuu”', bonusCupcakes: 3 },
        { id: 'note_betma_2', x: 6, z: 46, tag: 'Betma · Bazaar Street', text: '“Note #2: Betma poha and hot jalebis hit different, right? Eat fast before I steal all the sev on top! — Jaiuu”', bonusCupcakes: 3 },
      ],
      trainLine: 'AC Express Bus · Betma → Indore',
      memoryPhoto: {
        id: 'photo_betma',
        cityId: 'betma',
        x: 12,
        z: -26,
        title: 'Golden Hour Walk',
        caption: 'Warm sunrise laughs before our five-city birthday journey began!',
        tuneId: 'betma_flute',
        tuneName: 'Malwa Sunrise Flute',
        image: polaroidGolden,
      },
      cityQuest: {
        id: 'quest_betma',
        title: 'Betma Heritage Seva',
        summary: 'Serve in the Langar Hall, then find the Bhoj copper plate.',
        steps: [
          { id: 'betma_langar', kind: 'action', label: 'Serve food at Langar Hall', x: -60, z: -80, r: 10.5 },
          { id: 'betma_plate', kind: 'item', label: 'Find the Bhoj copper plate', x: -24, z: -18, r: 4.5, requires: 'betma_langar' },
        ],
      },
    },
    {
      id: 'indore',
      act: 2,
      name: 'Indore',
      region: 'Madhya Pradesh',
      timeLabel: 'Bright Afternoon',
      mood: 'bright_afternoon',
      transportType: 'train',
      layoutStyle: 'royal_indore_400',
      townRadius: 200,
      bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: 0, z: 12 },
      stationPos: { x: 150, z: 30 },
      busArrivalPos: { x: -40, z: 8.3 },
      geo: { lat: 22.88, lon: 76.25 },
      objective: 'Explore Rajwada Palace & Chowk Garden, feast at Chappan Dukan & Sarafa Bazaar (try Dusk/Night!), cross Khan River bridge, then board BDAY EXP at Indore Junction for Khandwa!',
      nextCityId: 'khandwa',
      landmarks: [
        { type: 'rajwada', x: -40, z: -30, rotY: 0, width: 44, depth: 28, height: 28, name: 'Rajwada Palace' },
        { type: 'rajwada_garden', x: -40, z: 22, rotY: 0, width: 40, depth: 24, height: 3, name: 'Rajwada Chowk Garden' },
        { type: 'sarafa_arch', x: -95, z: 40, rotY: 0, width: 60, depth: 20, height: 7, name: 'Sarafa Bazaar' },
        { type: 'krishnapura_chhatris', x: 45, z: -48, rotY: 0, width: 40, depth: 20, height: 16, name: 'Krishnapura Chhatris' },
        { type: 'kanch_mandir', x: -100, z: -30, rotY: 0, width: 20, depth: 20, height: 18, name: 'Kanch Mandir' },
        { type: 'bada_ganpati', x: -150, z: -30, rotY: 0, width: 22, depth: 22, height: 14, name: 'Bada Ganpati' },
        { type: 'gandhi_hall', x: 70, z: -23, rotY: 0, width: 44, depth: 26, height: 27, name: 'Gandhi Hall' },
        { type: 'central_museum', x: 140, z: -30, rotY: 0, width: 36, depth: 24, height: 10, name: 'Central Museum' },
        { type: 'dukan_56', x: 60, z: 35, rotY: 0, width: 70, depth: 22, height: 5, name: 'Chappan Dukan' },
        { type: 'indore_junction', x: 150, z: 30, rotY: 0, width: 60, depth: 24, height: 10, name: 'Indore Junction' },
        { type: 'lal_bagh_gate', x: 100, z: 70, rotY: 0, width: 24, depth: 4, height: 9, name: 'Lal Bagh Gate' },
        { type: 'lal_bagh_palace', x: 100, z: 110, rotY: 0, width: 70, depth: 40, height: 18, name: 'Lal Bagh Palace' },
        { type: 'annapurna_temple', x: -130, z: 110, rotY: 0, width: 36, depth: 30, height: 18, name: 'Annapurna Temple' },
        { type: 'khajrana_temple', x: 130, z: -130, rotY: 0, width: 34, depth: 30, height: 16, name: 'Khajrana Ganesh Temple' },
        { type: 'city_mall', x: 40, z: -130, rotY: 0, width: 40, depth: 30, height: 18, name: 'City Mall' },
        { type: 'pipliyapala_lake', x: -60, z: 130, rotY: 0, width: 60, depth: 40, height: 0, name: 'Pipliyapala Lake Park' },
      ],
      npcs: [
        {
          id: 'indore_chef',
          name: '56 Dukan Chaat Chef',
          role: 'Master of Sev & Bhutte Ka Kees',
          shopName: 'Chappan Dukan',
          miniGameId: 'sev_toss',
          miniGameLabel: 'Toss Extra Sev (15s)',
          x: 60,
          z: 22.8,
          rotY: Math.PI,
          tint: '#0f766e',
          turban: '#f5efe2',
          pantColor: '#293241',
          apronColor: '#fdf8f0',
          hatStyle: 'turban',
          hasMustache: true,
          giftDish: 'chaat',
          giftItem: {
            name: 'Ratlami Sev Chaat & Bhutte Ka Kees',
            buff: 'jump',
            buffDuration: 12,
            bonusCupcakes: 3,
            buffLabel: 'Super Jump (12s)',
          },
          giftQuote: 'Happy Birthday! Jaiuu paid in advance and begged me to pack the crispiest Chappan Dukan sev chaat and bhutte ka kees as a surprise birthday gift for you!',
          dialogue: [
            {
              speaker: '56 Dukan Chaat Chef',
              text: 'Aha! Birthday girl! A nervous guy in a huge hoodie ordered five plates of hot dog and extra Ratlami sev right along Chappan Dukan!',
            },
            {
              speaker: 'Jeetu',
              text: 'Definitely Jaiuu. Did he leave a clue?',
            },
            {
              speaker: '56 Dukan Chaat Chef',
              text: 'He muttered about heading home to Khandwa for hot desi-ghee jalebis and a football match! Head east to Indore Junction for the BDAY EXP.',
            },
          ],
        },
        {
          id: 'sarafa_halwai',
          name: 'Sarafa Halwai Ji',
          role: 'Night Bazaar Sweet Master',
          shopName: 'Sarafa Bazaar',
          x: -95,
          z: 27.6,
          rotY: Math.PI,
          tint: '#9a3412',
          turban: '#eab308',
          pantColor: '#f5efe2',
          apronColor: '#fff7ed',
          hatStyle: 'turban',
          hasMustache: true,
          giftDish: 'malpua',
          giftItem: {
            name: 'Saffron Rabri Malpua',
            buff: 'speed',
            buffDuration: 12,
            bonusCupcakes: 4,
            buffLabel: 'Sweet Rush (12s)',
          },
          giftQuote: 'Arre Jeetu beta, Happy Birthday! Jaiuu left strict orders: “The second she reaches Sarafa Bazaar, hand her our hottest saffron rabri malpua as a birthday present!”',
          dialogue: [
            {
              speaker: 'Sarafa Halwai Ji',
              text: 'Enjoy that warm malpua! Try switching Time to Dusk or Night to watch Sarafa transform from jewellery shops into glowing food stalls!',
            },
          ],
        },
      ],
      hazards: [
        { id: 'indore_tnt_1', type: 'tnt', x: 18, z: 18 },
      ],
      chests: [
        { id: 'indore_chest_1', kind: 'ornate', x: -40, z: -12, reward: 'Indori Sev Packet', bonusCupcakes: 4 },
        { id: 'indore_chest_2', kind: 'gilded', x: 70, z: -8, reward: 'Golden Rajwada Keychain', bonusCupcakes: 6 },
      ],
      cupcakePts: [
        [-40, 0], [-20, 0], [0, 0], [20, 0], [40, 0], [60, 0], [88, 0], [0, -24], [0, -48], [0, -70],
      ],
      stickyNotes: [
        { id: 'note_indore_1', x: -64, z: -22, tag: 'Indore · Rajwada Lane', text: '“Note #3: Counted how many times you said ‘just one more photo’ at Rajwada? Still zero compared to last year! — Jaiuu”', bonusCupcakes: 4 },
        { id: 'note_indore_2', x: 96, z: 28, tag: 'Indore · Chappan Walk', text: '“Note #4: Ordered extra Ratlami sev for you… then ate it myself on the train to Khandwa. oops lol — Jaiuu”', bonusCupcakes: 4 },
      ],
      trainLine: 'AC Bus or BDAY EXP · Indore → Khandwa',
      transportChoice: ['bus', 'train'],
      memoryPhoto: {
        id: 'photo_indore',
        cityId: 'indore',
        x: -40,
        z: 11,
        title: 'Sparklers at Rajwada',
        caption: 'Midnight giggles glowing brighter than the palace courtyard!',
        tuneId: 'indore_sitar',
        tuneName: 'Evening Sitar Chimes',
        image: polaroidSparklers,
      },
      cityQuest: {
        id: 'quest_indore',
        title: 'Sarafa After Dark',
        summary: 'Auto-switches to night! Collect 3 iconic Sarafa foods.',
        autoNightAt: { x: -95, z: 40, r: 36 },
        steps: [
          { id: 'indore_jalebi', kind: 'item', label: 'Jalebi (Sarafa Night)', x: -112, z: 26.5, r: 4.5 },
          { id: 'indore_bhutte', kind: 'item', label: 'Bhutte Ka Kees', x: -95, z: 26.5, r: 4.5 },
          { id: 'indore_dahivada', kind: 'item', label: 'Dahi Vada', x: -78, z: 26.5, r: 4.5 },
        ],
      },
    },
    {
      id: 'khandwa',
      act: 3,
      name: 'Khandwa',
      region: 'Town of Kunds, MP',
      timeLabel: 'Warm Sunset',
      mood: 'warm_sunset',
      transportType: 'train',
      layoutStyle: 'kunds_khandwa_300',
      townRadius: 150,
      bounds: { minX: -150, maxX: 150, minZ: -150, maxZ: 150 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: -70, z: -42 },
      stationPos: { x: -70, z: -55 },
      geo: { lat: 21.62, lon: 76.68 },
      objective: 'Hear Ghanta Ghar chime, visit the four stepped kunds, taste Lala Ji’s jalebis in Bombay Bazaar South, steer a boat at Hanuwantiya Jetty, and catch the train to Jalandhar!',
      nextCityId: 'jalandhar',
      landmarks: [
        { type: 'ghanta_ghar', x: 0, z: 0, rotY: 0, width: 10, depth: 10, height: 22, name: 'Ghanta Ghar' },
        { type: 'suraj_kund', x: 105, z: 0, rotY: 0, width: 22, depth: 22, height: 0, name: 'Suraj Kund' },
        { type: 'padam_kund', x: -105, z: 0, rotY: 0, width: 22, depth: 22, height: 0, name: 'Padam Kund' },
        { type: 'bhima_kund', x: 0, z: 105, rotY: 0, width: 22, depth: 22, height: 0, name: 'Bhima Kund' },
        { type: 'rameshwar_kund', x: 0, z: -105, rotY: 0, width: 22, depth: 22, height: 0, name: 'Rameshwar Kund' },
        { type: 'dadaji_darbar', x: -75, z: 75, rotY: 0, width: 56, depth: 46, height: 18, name: 'Dadaji Dhuniwale Darbar' },
        { type: 'tulja_bhavani', x: -75, z: 125, rotY: 0, width: 24, depth: 24, height: 14, name: 'Tulja Bhavani Temple' },
        { type: 'gauri_kunj', x: 55, z: -45, rotY: 0, width: 34, depth: 26, height: 10, name: 'Gauri Kunj' },
        { type: 'ganguly_house', x: 100, z: -45, rotY: 0, width: 22, depth: 18, height: 8, name: 'Ganguly House' },
        { type: 'bombay_bazaar_south', x: 50, z: 16, rotY: 0, width: 60, depth: 12, height: 7, name: 'Bombay Bazaar South' },
        { type: 'bombay_bazaar_north', x: 50, z: -16, rotY: 0, width: 60, depth: 12, height: 7, name: 'Bombay Bazaar North' },
        { type: 'collectorate', x: 65, z: 65, rotY: 0, width: 44, depth: 24, height: 12, name: 'Collectorate' },
        { type: 'khandwa_junction', x: -70, z: -55, rotY: 0, width: 60, depth: 22, height: 9, name: 'Khandwa Junction' },
        { type: 'vitthal_mandir', x: -35, z: 35, rotY: 0, width: 16, depth: 16, height: 11, name: 'Vitthal Mandir' },
        { type: 'nagchun_dam', x: 60, z: -125, rotY: 0, width: 70, depth: 36, height: 2, name: 'Nagchun Dam Lake' },
        { type: 'hanuwantiya_jetty', x: 125, z: 120, rotY: 0, width: 26, depth: 20, height: 3, name: 'Hanuwantiya Jetty' },
      ],
      npcs: [
        {
          id: 'lala_ji',
          name: 'Lala Ji Jalebiwala',
          role: 'Sweet Shop Legend',
          shopName: 'Lala Ji Jalebi Bhandar',
          miniGameId: 'jalebi_swirl',
          miniGameLabel: 'Swirl Hot Jalebis (15s)',
          x: 50,
          z: 7.8,
          rotY: Math.PI,
          tint: '#9a3412',
          turban: '#d97706',
          pantColor: '#f5ebd6',
          apronColor: '#fff9eb',
          hatStyle: 'turban',
          hasMustache: true,
          giftDish: 'jalebi',
          giftItem: {
            name: 'Hot Desi-Ghee Crispy Jalebis',
            buff: 'both',
            buffDuration: 14,
            bonusCupcakes: 4,
            buffLabel: 'Speed + Jump (14s)',
          },
          giftQuote: 'Happy Birthday beta! Jaiuu stopped right here in Bombay Bazaar South and said, “Make a golden box of your freshest desi-ghee jalebis for Jeetu!”',
          dialogue: [
            {
              speaker: 'Lala Ji Jalebiwala',
              text: 'Namaste beta! Pull up a seat on our teak bench for hot crispy jalebis straight from the brass kadhai. Have you seen all four stepped kunds and Gauri Kunj yet?',
            },
            {
              speaker: 'Jeetu',
              text: 'This whole town smells of jalebis and old melodies! Wait—where is Jaiuu?',
            },
            {
              speaker: 'Lala Ji Jalebiwala',
              text: 'PLOT TWIST! He whispered “tell Jeetu I went North for the BIG surprise!” He boarded the northbound Express from Khandwa Junction straight to JALANDHAR, Punjab!',
            },
            {
              speaker: 'Jeetu',
              text: 'JALANDHAR?! First a boat ride at Hanuwantiya Jetty, then back to Khandwa Junction!',
            },
          ],
        },
      ],
      hazards: [
        { id: 'khandwa_tnt_1', type: 'tnt', x: 26, z: 32 },
        { id: 'khandwa_tnt_2', type: 'tnt', x: -24, z: -24 },
      ],
      chests: [
        { id: 'khandwa_chest_1', kind: 'ornate', x: 88, z: -10, reward: 'Kund Heritage Box', bonusCupcakes: 5 },
        { id: 'khandwa_chest_2', kind: 'gilded', x: 40, z: 84, reward: 'Northbound Express Ticket', bonusCupcakes: 6 },
      ],
      cupcakePts: [
        [0, -20], [20, 0], [0, 20], [-20, 0],
        [44, 0], [82, 0], [-44, 0], [-82, 0],
        [0, 46], [0, 82], [0, -46], [0, -82],
        [55, -28], [60, -102], [-70, -34], [108, 120],
      ],
      stickyNotes: [
        { id: 'note_khandwa_1', x: 55, z: -30, tag: 'Khandwa · Gauri Kunj', text: '“Note #5: Cue dramatic Kishore Kumar song! You almost caught me right here at Gauri Kunj. — Jaiuu”', bonusCupcakes: 4 },
        { id: 'note_khandwa_2', x: 112, z: 120, tag: 'Khandwa · Hanuwantiya Pier', text: '“Note #6: Hop in the boat and reach the island before heading north to Punjab!! — Jaiuu”', bonusCupcakes: 4 },
      ],
      trainLine: 'BDAY EXP Scenic Rail · Khandwa → Jalandhar',
      memoryPhoto: {
        id: 'photo_khandwa',
        cityId: 'khandwa',
        x: 55,
        z: -28,
        title: 'Floating Kund Lanterns',
        caption: 'Quiet bells, glowing water reflections, and timeless songs.',
        tuneId: 'khandwa_bells',
        tuneName: 'Kund Temple Bell Serenade',
        image: polaroidLanterns,
      },
      cityQuest: {
        id: 'quest_khandwa',
        title: 'Lights of the Four Kunds',
        summary: 'Light a warm diya at Suraj, Padam, Bhima, and Rameshwar Kund.',
        steps: [
          { id: 'diya_suraj', kind: 'diya', label: 'Light diya at Suraj Kund', x: 92, z: 0, r: 6.5 },
          { id: 'diya_padam', kind: 'diya', label: 'Light diya at Padam Kund', x: -92, z: 0, r: 6.5 },
          { id: 'diya_bhima', kind: 'diya', label: 'Light diya at Bhima Kund', x: 0, z: 92, r: 6.5 },
          { id: 'diya_rameshwar', kind: 'diya', label: 'Light diya at Rameshwar Kund', x: 0, z: -92, r: 6.5 },
        ],
      },
    },
    {
      id: 'jalandhar',
      act: 4,
      name: 'Jalandhar',
      region: 'Punjab',
      timeLabel: 'Festive Twilight',
      mood: 'festive_twilight',
      transportType: 'train',
      layoutStyle: 'punjab_jalandhar_400',
      townRadius: 200,
      bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: -150, z: 43 },
      stationPos: { x: -150, z: 30 },
      eastwoodGatePos: { x: 188, z: 0 },
      geo: { lat: 31.42, lon: 75.35 },
      objective: 'Sip kulhad mango lassi with Haveli Host at Model Town Market, explore Devi Talab, Talhan & Wonderland, then head to Eastwood Village via GT Road East or Station!',
      nextCityId: 'eastwood',
      landmarks: [
        { type: 'devi_talab_tank', x: -70, z: -80, rotY: 0, width: 70, depth: 70, height: 0, name: 'Devi Talab Tank' },
        { type: 'devi_talab', x: -70, z: -135, rotY: 0, width: 34, depth: 30, height: 24, name: 'Devi Talab Mandir' },
        { type: 'imam_nasir', x: -55, z: 50, rotY: 0, width: 34, depth: 30, height: 18, name: 'Imam Nasir and Jama Masjid' },
        { type: 'old_shiv_mandir', x: -100, z: 50, rotY: 0, width: 18, depth: 18, height: 13, name: 'Old Shiv Mandir' },
        { type: 'gur_mandi', x: -70, z: 22, rotY: 0, width: 70, depth: 14, height: 7, name: 'Gur Mandi Bazaar' },
        { type: 'sodal_mandir', x: -140, z: -80, rotY: 0, width: 24, depth: 24, height: 12, name: 'Sodal Mandir' },
        { type: 'talhan_gurudwara', x: 70, z: -50, rotY: 0, width: 28, depth: 26, height: 14, name: 'Talhan Gurudwara' },
        { type: 'model_town', x: 45, z: 20, rotY: 0, width: 60, depth: 14, height: 8, name: 'Model Town Market' },
        { type: 'sports_market', x: 120, z: 20, rotY: 0, width: 60, depth: 14, height: 7, name: 'Sports Goods Market' },
        { type: 'st_marys', x: 45, z: 50, rotY: 0, width: 22, depth: 34, height: 20, name: 'St. Mary’s Cathedral' },
        { type: 'nikku_park', x: 110, z: 55, rotY: 0, width: 50, depth: 40, height: 6, name: 'Nikku Park' },
        { type: 'jalandhar_junction', x: -150, z: 30, rotY: 0, width: 60, depth: 22, height: 9, name: 'Jalandhar City Station' },
        { type: 'wonderland', x: -120, z: 135, rotY: 0, width: 80, depth: 60, height: 20, name: 'Wonderland Park' },
        { type: 'jang_azadi', x: -150, z: -155, rotY: 0, width: 60, depth: 60, height: 45, name: 'Jang-e-Azadi Memorial' },
        { type: 'science_city', x: 125, z: -130, rotY: 0, width: 80, depth: 60, height: 18, name: 'Science City' },
        { type: 'desh_bhagat', x: 60, z: 135, rotY: 0, width: 36, depth: 24, height: 11, name: 'Desh Bhagat Yadgar Hall' },
      ],
      npcs: [
        {
          id: 'haveli_host',
          name: 'Haveli Host',
          role: 'Warm Punjabi Welcomer',
          shopName: 'Model Town Lassi & Kite Corner',
          miniGameId: 'kite_catch',
          miniGameLabel: 'Catch Kites & Petals (15s)',
          x: 45,
          z: 11.4,
          rotY: Math.PI,
          tint: '#9f1239',
          turban: '#d97706',
          pantColor: '#faf3e0',
          apronColor: '#fef3c7',
          hatStyle: 'turban',
          hasMustache: true,
          hasBeard: true,
          giftDish: 'lassi',
          giftItem: {
            name: 'Tall Kulhad Sweet Mango Lassi',
            buff: 'heal_speed',
            buffDuration: 14,
            bonusCupcakes: 4,
            buffLabel: 'Full Hearts + Speed',
          },
          giftQuote: 'Sat Sri Akal, birthday queen! Jaiuu told us to hand you our tallest creamy kulhad lassi right here in Model Town Market!',
          dialogue: [
            {
              speaker: 'Haveli Host',
              text: 'Sat Sri Akal, birthday queen! Sit on our teak bench for chilled kulhad lassi—the grand finale is right down GT Road East at Eastwood Village!',
            },
            {
              speaker: 'Jeetu',
              text: 'Can I walk straight east down GT Road or take the train from Jalandhar City Station?',
            },
            {
              speaker: 'Haveli Host',
              text: 'Both! Head through the fairy-lit Eastwood Gate past Sports Goods Market, OR catch BDAY EXP back at the station. No traps ahead—just cake and warm lights!',
            },
          ],
        },
      ],
      hazards: [
        { id: 'jal_tnt_1', type: 'tnt', x: -24, z: 32 },
        { id: 'jal_tnt_2', type: 'tnt', x: 86, z: -18 },
      ],
      chests: [
        { id: 'jal_chest_1', kind: 'ornate', x: -70, z: -40, reward: 'Phulkari Ribbon', bonusCupcakes: 5 },
        { id: 'jal_chest_2', kind: 'gilded', x: 148, z: 10, reward: 'VIP Birthday Pass', bonusCupcakes: 7 },
      ],
      cupcakePts: [
        [20, 0], [60, 0], [100, 0], [140, 0],
        [-20, 0], [-60, 0], [-100, 0],
        [0, -24], [0, -64], [0, 24], [0, 64],
        [-70, -118], [70, -34], [110, 32], [-120, 98], [60, 118],
      ],
      stickyNotes: [
        { id: 'note_jal_1', x: -150, z: -120, tag: 'Jalandhar · Minar Path', text: '“Note #7: Almost there, birthday queen! Promise I actually saved the best cake slice for you. — Jaiuu”', bonusCupcakes: 5 },
        { id: 'note_jal_2', x: 168, z: 9, tag: 'Jalandhar · GT Road East', text: '“Note #8: Walk right through the fairy-lit Eastwood Gate just ahead! No traps, just vibes! — Jaiuu”', bonusCupcakes: 5 },
      ],
      trainLine: 'Auto-Rickshaw · Jalandhar → Eastwood Village',
      exitTransport: 'auto_rickshaw',
      memoryPhoto: {
        id: 'photo_jalandhar',
        cityId: 'jalandhar',
        x: -70,
        z: -40,
        title: 'Blossom Stroll',
        caption: 'Loud dhols, sweet mango lassi, and brightest Punjabi colours!',
        tuneId: 'jalandhar_dhol',
        tuneName: 'Phulkari Folk Dhol',
        image: polaroidBlossom,
      },
      cityQuest: {
        id: 'quest_jalandhar',
        title: 'Wings for Talhan',
        summary: 'Find a toy aeroplane and offer it on the Talhan Gurudwara shelves.',
        steps: [
          { id: 'jal_plane', kind: 'item', label: 'Find the toy aeroplane', x: 86, z: 10, r: 4.8 },
          { id: 'jal_offer', kind: 'offer', label: 'Offer plane at Talhan Gurudwara', x: 70, z: -34, r: 9.0, requires: 'jal_plane' },
        ],
      },
    },
    {
      id: 'eastwood',
      act: 5,
      name: 'Eastwood Village',
      region: 'Jalandhar–Phagwara Highway',
      timeLabel: 'Evening High Street Lights',
      mood: 'starry_night_fairy_lights',
      layoutStyle: 'eastwood_highstreet_280',
      townRadius: 140,
      bounds: { minX: -140, maxX: 140, minZ: -140, maxZ: 140 },
      groundY: 0,
      hasHazards: false,
      spawn: { x: 0, z: 86 },
      stationPos: null,
      geo: { lat: 31.26, lon: 75.70 },
      objective: 'Stroll the fairy-lit high street past cafés, the Play Zone Toy Train, and Rangla Punjab Haveli to Jaiuu’s Celebration Lawn Gazebo!',
      nextCityId: null,
      finaleGazebo: { x: 0, z: -100 },
      landmarks: [
        { type: 'eastwood_arch', x: 0, z: 75, width: 26, depth: 4, height: 10, rotY: 0, name: 'Entrance Arch' },
        { type: 'eastwood_parking', x: -70, z: 70, width: 80, depth: 30, height: 2, rotY: 0, name: 'Parking' },
        { type: 'eastwood_west_shops', x: -22, z: 0, width: 16, depth: 110, height: 10, rotY: 0, name: 'West Shop Row' },
        { type: 'eastwood_east_shops', x: 22, z: 0, width: 16, depth: 110, height: 10, rotY: 0, name: 'East Shop Row' },
        { type: 'plaza_fountain', x: 0, z: -10, width: 10, depth: 10, height: 4, rotY: 0, name: 'Plaza Fountain' },
        { type: 'eastwood_food_court', x: 60, z: -30, width: 40, depth: 30, height: 8, rotY: 0, name: 'Food Court' },
        { type: 'eastwood_cinema', x: 65, z: 25, width: 44, depth: 36, height: 14, rotY: 0, name: 'Cinema' },
        { type: 'play_zone', x: -70, z: 0, width: 60, depth: 50, height: 6, rotY: 0, name: 'Play Zone and Toy Train' },
        { type: 'celebration_lawn', x: 0, z: -100, width: 90, depth: 50, height: 4, rotY: 0, name: 'Celebration Lawn' },
        { type: 'rangla_punjab', x: 95, z: -90, width: 70, depth: 60, height: 9, rotY: 0, name: 'Rangla Punjab Haveli' },
      ],
      npcs: [
        {
          id: 'greko_barista',
          name: 'Barista Maya',
          role: 'Head Espresso Artist',
          shopName: 'Gully Brew House',
          x: -11.4,
          z: 18.0,
          rotY: Math.PI / 2,
          tint: '#1e3a5f',
          turban: '#3b2416',
          pantColor: '#25262e',
          apronColor: '#3f2e24',
          hatStyle: 'barista',
          isFemale: true,
          giftDish: 'espresso',
          giftItem: {
            name: 'Gully Iced Caramel Espresso',
            buff: 'both',
            buffDuration: 15,
            bonusCupcakes: 4,
            buffLabel: 'Speed + Jump (15s)',
          },
          giftQuote: 'Happy Birthday, Jeetu! Jaiuu came by our West Shop Row terrace earlier and said, “Give her our smoothest iced caramel espresso on me — she’s earned it after crossing five cities!”',
          dialogue: [
            {
              speaker: 'Barista Maya',
              text: 'Hope you love that espresso! Stroll north past the Plaza Fountain — Jaiuu is waiting on the Celebration Lawn!',
            },
          ],
        },
        {
          id: 'bakery_chef',
          name: 'Chef Aarav',
          role: 'Artisan Pastry Chef',
          shopName: 'Artisan Bakery',
          x: 11.4,
          z: -14.0,
          rotY: -Math.PI / 2,
          tint: '#fffaf3',
          turban: '#2c1e16',
          pantColor: '#2e2b33',
          apronColor: '#a63446',
          hatStyle: 'chef',
          hasMustache: false,
          giftDish: 'pastry',
          giftItem: {
            name: 'Berry Cream Croissant & Pastry',
            buff: 'heal_speed',
            buffDuration: 14,
            bonusCupcakes: 5,
            buffLabel: 'Full Hearts + Speed',
          },
          giftQuote: 'Happy Birthday! Jaiuu picked out our flakiest berry cream pastry on the East Shop Row himself and made me promise to hand it straight to you!',
          dialogue: [
            {
              speaker: 'Chef Aarav',
              text: 'Baked warm just minutes ago! Enjoy every flaky bite before heading north to the Celebration Lawn cake cutting!',
            },
          ],
        },
        {
          id: 'coffeebean_barista',
          name: 'Barista Kabir',
          role: 'Cold Brew & Shake Specialist',
          shopName: 'Banyan Leaf Roasters',
          x: 44.5,
          z: -24.0,
          rotY: -Math.PI / 2,
          tint: '#3c2a4d',
          turban: '#1f1612',
          pantColor: '#1f232b',
          apronColor: '#2c221d',
          hatStyle: 'barista',
          hasMustache: true,
          giftDish: 'shake',
          giftItem: {
            name: 'Belgian Chocolate Hazelnut Shake',
            buff: 'both',
            buffDuration: 15,
            bonusCupcakes: 4,
            buffLabel: 'Speed + Jump (15s)',
          },
          giftQuote: 'Happy Birthday, superstar! Jaiuu left a note right behind our Food Court counter: “Hand Jeetu a thick chocolate hazelnut shake with extra whipped cream as my birthday gift!”',
          dialogue: [
            {
              speaker: 'Barista Kabir',
              text: 'Cheers! The whole high street—and even Rangla Punjab Haveli next door—is celebrating tonight!',
            },
          ],
        },
      ],
      hazards: [],
      chests: [],
      cupcakePts: [
        [0, 62], [0, 44], [0, 26], [0, 6], [0, -24], [0, -44], [0, -64], [38, 12], [-44, -22], [58, -86],
      ],
      stickyNotes: [
        { id: 'note_east_1', x: 6.2, z: -32.0, tag: 'Eastwood · High Street', text: '“Note #9: Snap one last selfie by the Plaza Fountain before walking onto the Celebration Lawn! — Jaiuu”', bonusCupcakes: 5 },
        { id: 'note_east_2', x: -42.0, z: 0.0, tag: 'Eastwood · Toy Train Lawn', text: '“Note #10: Hop on the toy train once, then meet me under the Birthday Gazebo. Happy Birthday, Jeetu!! — Jaiuu”', bonusCupcakes: 5 },
      ],
      trainLine: 'Final Destination',
      memoryPhoto: {
        id: 'photo_eastwood',
        cityId: 'eastwood',
        x: 0,
        z: -56,
        title: 'Cozy Café Evening',
        caption: 'Fairy lights, warm smiles, and the finale waiting just ahead!',
        tuneId: 'eastwood_box',
        tuneName: 'High Street Music Box',
        image: polaroidCafe,
      },
      cityQuest: {
        id: 'quest_eastwood',
        title: 'Evening High Street Finale',
        summary: 'Ride the Play Zone Toy Train and collect 3 glowing lanterns.',
        steps: [
          { id: 'ew_train', kind: 'ride', label: 'Ride the Play Zone Toy Train', x: -70, z: 0, r: 28 },
          { id: 'ew_lantern_1', kind: 'item', label: 'Collect Lantern 1 (Arch Walk)', x: 0, z: 38, r: 4.5 },
          { id: 'ew_lantern_2', kind: 'item', label: 'Collect Lantern 2 (Plaza)', x: 0, z: -26, r: 4.5 },
          { id: 'ew_lantern_3', kind: 'item', label: 'Collect Lantern 3 (Lawn)', x: 0, z: -78, r: 4.5 },
        ],
      },
    },
    TEST_TOWN_CONFIG,
  ],

  excuseBubbles: [
    { id: 1, text: '“Traffic on NH-1 was crazy!”', reply: 'Eep! Okay maybe I was baking the cake!' },
    { id: 2, text: '“The cow asked for that name!”', reply: 'I SWEAR she nodded at me!' },
    { id: 3, text: '“I got distracted by jalebis!”', reply: 'Warm orange spirals are impossible to resist!' },
    { id: 4, text: '“It was a scenic surprise test!”', reply: 'You passed with 100/10 style!' },
    { id: 5, text: '“Okay fine, Happy Birthday Jeetu!”', reply: 'I just wanted to see your smile in Eastwood Village!' },
  ],

  cake: {
    title: 'Miraculous Ladybug & Cat Noir 3-Tier Cake',
    candleCount: 7,
    hintBlow: 'Tap or Hold to Blow Out the 7 Candles',
    hintCut: 'Swipe or Click to Slice the Birthday Cake',
  },

  birthdayLetter: {
    title: 'Happy Birthday, Jeetu!',
    subtitle: 'From your chaotic best friend, Jaiuu',
    paragraphs: [
      'Even after dragging you across Betma, Indore, Khandwa, and Jalandhar (and yes, naming an adorable cow after you—no regrets!), there is nobody else I would rather share ridiculous adventures with.',
      'Thank you for every laugh, every chai break, every dramatic eye-roll when my plans go slightly sideways, and for turning ordinary days into unforgettable stories.',
      'Here is to a year full of warm fairy lights, crispy jalebis, lucky charm vibes, and endless happy adventures. Happy Birthday, superstar!',
    ],
    signature: 'Always cheering for you, Jaiuu',
  },

  polaroids: [
    {
      id: 1,
      title: 'Golden Hour Magic',
      city: 'Betma',
      caption: 'Morning sunbeams and the start of every crazy birthday plot.',
      image: polaroidGolden,
      rotate: -3.5,
    },
    {
      id: 2,
      title: 'Cozy Café Catch-ups',
      city: 'Eastwood Village',
      caption: 'Espresso foam, endless gossip, and planning the next getaway.',
      image: polaroidCafe,
      rotate: 2.8,
    },
    {
      id: 3,
      title: 'Floating Lantern Skies',
      city: 'Jalandhar',
      caption: 'Wishes glowing warm against the indigo twilight sky.',
      image: polaroidLanterns,
      rotate: -2.2,
    },
    {
      id: 4,
      title: 'Blossom Promenade',
      city: 'Indore',
      caption: 'Bright afternoon laughs between Rajwada and 56 Dukan.',
      image: polaroidBlossom,
      rotate: 3.1,
    },
    {
      id: 5,
      title: 'Picnic & Daydreams',
      city: 'Khandwa',
      caption: 'Sweet memories, lavender breezes, and extra crispy jalebis.',
      image: polaroidLavender,
      rotate: -1.8,
    },
    {
      id: 6,
      title: 'Sparklers at Midnight',
      city: 'Birthday Finale',
      caption: 'Here is to another bright, loud, joy-packed year ahead!',
      image: polaroidSparklers,
      rotate: 2.5,
    },
  ],
};

// Merge per-city declarative metadata (facts, water/worship zones, walking NPCs, outer houses)
STORY_CONFIG.cities.forEach((city) => {
  const meta = CITY_META_BY_ID[city.id];
  if (!meta) return;
  if (!city.origin && meta.origin) city.origin = meta.origin;
  if (!city.waterZones && meta.waterZones) city.waterZones = meta.waterZones;
  if (!city.worshipZones && meta.worshipZones) city.worshipZones = meta.worshipZones;
  if (!city.walkingLines && meta.walkingLines) city.walkingLines = meta.walkingLines;
  if (!city.outerHouses && meta.outerHouses) city.outerHouses = meta.outerHouses;
  const facts = meta.landmarkFacts || {};
  (city.landmarks || []).forEach((lm) => {
    const f = facts[lm.type];
    if (f) {
      if (!lm.fact) lm.fact = f.fact;
      if (!lm.width) lm.width = f.width;
      if (!lm.depth) lm.depth = f.depth;
      if (!lm.icon) lm.icon = f.icon;
      if (f.isWorship && lm.isWorship === undefined) lm.isWorship = true;
    }
  });
});

/**
 * Pure helper enforcing strict companion cow physics in true 3D (X, Z):
 * - NEVER jumps when player jumps (cow.y = groundY, cow.vy = 0)
 * - Tilts head upward curiously when Jeetu jumps overhead
 * - Executes horizontal Cow Stampede Dash along player's 3D heading
 */
export function updateCowCompanion(cowState, playerState, city, dt) {
  if (!cowState.joined) return cowState;
  const b = city.bounds || { minX: -35, maxX: 45, minZ: -30, maxZ: 28 };
  const fx = Math.sin(playerState.yaw || 0);
  const fz = Math.cos(playerState.yaw || 0);
  // Stand slightly behind and to the side so the cow never walks straight into Jeetu
  const rx = fz;
  const rz = -fx;
  const targetX = playerState.x - fx * 3.8 + rx * 1.4;
  const targetZ = playerState.z - fz * 3.8 + rz * 1.4;

  // STRICT: grounded always
  cowState.y = city.groundY || 0;
  cowState.vy = 0;

  const distToPlayer = Math.hypot(playerState.x - cowState.x, playerState.z - cowState.z);

  if (cowState.stampedeTimer > 0) {
    cowState.stampedeTimer = Math.max(0, cowState.stampedeTimer - dt);
    cowState.x += cowState.stampedeDirX * 19.0 * dt;
    cowState.z += cowState.stampedeDirZ * 19.0 * dt;
    cowState.x = Math.max(b.minX + 1, Math.min(b.maxX - 1, cowState.x));
    cowState.z = Math.max(b.minZ + 1, Math.min(b.maxZ - 1, cowState.z));
    cowState.yaw = Math.atan2(cowState.stampedeDirX, cowState.stampedeDirZ);
    cowState.speed = 19.0;
  } else if (distToPlayer < 3.0) {
    // Wait politely without pushing or dragging Jeetu!
    cowState.speed *= 0.72;
  } else {
    const dx = targetX - cowState.x;
    const dz = targetZ - cowState.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.75) {
      const followSpeed = Math.min(10.8, 3.6 + dist * 1.3);
      const step = Math.min(dist, followSpeed * dt);
      cowState.x += (dx / dist) * step;
      cowState.z += (dz / dist) * step;
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - (cowState.yaw || 0);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cowState.yaw = (cowState.yaw || 0) + diff * Math.min(1, dt * 7);
      cowState.speed = step / Math.max(dt, 0.001);
    } else {
      cowState.speed *= 0.78;
    }
  }

  // Curious upward head tilt when Jeetu jumps above ground (or when being petted!)
  const desiredTilt = playerState.y > (city.groundY || 0) + 0.55 ? 0.45 : 0;
  cowState.headTiltAngle += (desiredTilt - cowState.headTiltAngle) * Math.min(1, dt * 8.5);
  return cowState;
}

export function checkProximityInteractable(playerPos, city, interactedIds, hasTicket = false, cowState = null) {
  if (!city) return null;
  let closest = null;
  let minDist = 5.4;

  // Dynamic Pet Cow prompt in ANY city once Jeetu the Cow has joined!
  if (cowState?.joined) {
    const dc = Math.hypot(playerPos.x - cowState.x, playerPos.z - cowState.z);
    if (dc < 5.2) {
      minDist = dc;
      closest = {
        kind: 'pet_cow',
        id: 'pet_cow',
        label: 'Pet Jeetu the Cow',
        target: { isCow: true, name: 'Jeetu the Cow', x: cowState.x, z: cowState.z },
      };
    }
  }

  for (const npc of city.npcs || []) {
    // Skip static cow entry once cow has joined (handled dynamically above!)
    if (npc.isCow && cowState?.joined) continue;
    const dist = Math.hypot(playerPos.x - npc.x, playerPos.z - (npc.z || 0));
    if (dist < minDist) {
      minDist = dist;
      const hasPendingGift = !!npc.giftDish && !interactedIds?.has(`gift_${npc.id}`);
      closest = {
        kind: 'npc',
        id: npc.id,
        label: npc.isCow
          ? 'Talk to Cute Cow'
          : hasPendingGift
          ? `Receive Gift from ${npc.name}`
          : `Talk to ${npc.name}`,
        target: npc,
      };
    }
  }

  if (city.stationPos) {
    const sp = city.stationPos;
    const isBus = city.transportType === 'bus';
    const counterX = sp.x - 1.8;
    const counterZ = sp.z + 0.9;
    const counterDist = Math.hypot(playerPos.x - counterX, playerPos.z - counterZ);
    if (!hasTicket && counterDist < 4.6) {
      closest = {
        kind: 'ticket',
        id: `ticket_${city.id}`,
        label: isBus ? 'Buy Bus Ticket' : 'Buy Train Ticket',
        target: { x: counterX, z: counterZ },
      };
    }

    const doorX = isBus ? sp.x + 2.85 : sp.x + 0.02;
    const doorZ = sp.z - 3.65;
    const doorDist = Math.hypot(playerPos.x - doorX, playerPos.z - doorZ);
    const platDist = Math.hypot(playerPos.x - sp.x, playerPos.z - sp.z);
    if (hasTicket && (doorDist < 5.8 || platDist < 6.4)) {
      closest = {
        kind: 'train',
        id: `station_${city.id}`,
        label: isBus
          ? `Board AC Bus → ${city.nextCityId ? city.nextCityId.toUpperCase() : 'INDORE'}`
          : `Board BDAY EXP → ${city.nextCityId ? city.nextCityId.toUpperCase() : 'FINALE'}`,
        target: { x: doorX, z: doorZ },
      };
    } else if (!hasTicket && doorDist < 3.6 && !closest) {
      closest = {
        kind: 'train_locked',
        id: `train_locked_${city.id}`,
        label: isBus ? 'Need Bus Ticket (Counter)' : 'Need Ticket (Visit Counter)',
        target: { x: counterX, z: counterZ },
      };
    }
  }

  // Hidden Cheeky Jaiuu Sticky Notes
  for (const note of city.stickyNotes || []) {
    if (interactedIds?.has(note.id)) continue;
    const dn = Math.hypot(playerPos.x - note.x, playerPos.z - note.z);
    if (dn < 3.4) {
      closest = {
        kind: 'sticky_note',
        id: note.id,
        label: 'Read Jaiuu’s Sticky Note',
        target: note,
      };
    }
  }

  // City Signature Chai / Street-Food Tasting
  if (city.snack) {
    const ds = Math.hypot(playerPos.x - city.snack.x, playerPos.z - city.snack.z);
    if (ds < 4.3) {
      closest = {
        kind: 'snack',
        id: city.snack.id,
        label: city.snack.label,
        target: city.snack,
      };
    }
  }

  // Special Interactive Landmark Prompts: Gurudwara Square Sarovar Pond, Walk-In Temples & Playable Children's Park Ride
  for (const lm of city.landmarks || []) {
    if (lm.type === 'gurudwara_betma') {
      // Pond offset defaults to local (0, +6.4) for compact towns, or lm.pondOffsetZ (12 m) in 240 m Betma
      const ry = lm.rotY || 0;
      const offZ = lm.pondOffsetZ ?? 6.4;
      const pondX = lm.x + offZ * Math.sin(ry);
      const pondZ = (lm.z || 0) + offZ * Math.cos(ry);
      const dPond = Math.hypot(playerPos.x - pondX, playerPos.z - pondZ);
      const maxR = offZ > 8 ? 10.8 : 8.6;
      if (dPond < maxR && dPond > 2.2) {
        closest = {
          kind: 'sarovar',
          id: `sarovar_${city.id}`,
          label: 'Feed Fish / Watch Sarovar',
          target: { x: pondX, z: pondZ, lm },
        };
      }
    } else if (lm.type === 'radha_krishna_temple' || lm.type === 'eastwood_temple' || lm.type === 'betma_mandir') {
      const dTemple = Math.hypot(playerPos.x - lm.x, playerPos.z - (lm.z || 0));
      if (dTemple < 8.6) {
        closest = {
          kind: 'temple',
          id: `temple_${lm.type}`,
          label:
            lm.type === 'betma_mandir'
              ? 'Take Aashirwaad (Mahadev Mandir)'
              : lm.type === 'radha_krishna_temple'
              ? 'Take Aashirwaad (Radha Krishna)'
              : 'Take Aashirwaad (Eastwood Mandir)',
          target: { x: lm.x, z: lm.z || 0, lm },
        };
      }
    } else if (lm.type === 'football_ground') {
      const dPitch = Math.hypot(playerPos.x - lm.x, playerPos.z - (lm.z || 0));
      if (dPitch < 11.5) {
        closest = {
          kind: 'football',
          id: `football_${city.id}`,
          label: 'Play Football at Khandwa Ground',
          target: { x: lm.x, z: lm.z || 0, lm },
        };
      }
    } else if (lm.type === 'childrens_park' || lm.type === 'nikku_park') {
      const dPark = Math.hypot(playerPos.x - lm.x, playerPos.z - (lm.z || 0));
      const maxR = lm.type === 'nikku_park' ? 14.5 : 7.6;
      if (dPark < maxR) {
        closest = {
          kind: 'park_ride',
          id: `park_${city.id}`,
          label: lm.type === 'nikku_park' ? 'Ride Nikku Park Merry-Go-Round' : 'Ride the Merry-Go-Round',
          target: { x: lm.x, z: lm.z || 0, lm },
        };
      }
    } else if (lm.type === 'play_zone') {
      const dZone = Math.hypot(playerPos.x - lm.x, playerPos.z - (lm.z || 0));
      if (dZone < 29.0) {
        closest = {
          kind: 'park_ride',
          id: 'toy_train_eastwood',
          label: 'Ride Eastwood Toy Train',
          target: { x: lm.x, z: lm.z || 0, lm },
        };
      }
    } else if (lm.type === 'hanuwantiya_jetty') {
      const tipX = city.boatBay?.jettyTipX ?? 137.0;
      const tipZ = city.boatBay?.jettyTipZ ?? 120.0;
      const dJetty = Math.hypot(playerPos.x - tipX, playerPos.z - tipZ);
      if (dJetty < 12.5) {
        closest = {
          kind: 'boat_ride',
          id: `boat_${city.id}`,
          label: 'Board Boat Ride',
          target: { x: tipX, z: tipZ, lm },
        };
      }
    }
  }

  // GT Road East direct archway travel into Eastwood Village (Jalandhar → Eastwood via Auto-Rickshaw)
  if (city.eastwoodGatePos && city.nextCityId) {
    const eg = city.eastwoodGatePos;
    if (Math.hypot(playerPos.x - eg.x, playerPos.z - eg.z) < 11.5) {
      closest = {
        kind: 'eastwood_gate',
        id: 'eastwood_gt_gate',
        label: city.exitTransport === 'auto_rickshaw'
          ? 'Take Auto-Rickshaw → Eastwood Village'
          : 'Travel to Eastwood Village',
        target: { x: eg.x, z: eg.z, cityId: city.nextCityId, transport: city.exitTransport || 'auto_rickshaw' },
      };
    }
  }

  return closest;
}

export function advanceFinaleFlow(currentState) {
  switch (currentState) {
    case GAME_STATES.FINALE_EXCUSES:
      return GAME_STATES.FINALE_HUG;
    case GAME_STATES.FINALE_HUG:
      return GAME_STATES.FINALE_CAKE_BLOW;
    case GAME_STATES.FINALE_CAKE_BLOW:
      return GAME_STATES.FINALE_CAKE_CUT;
    case GAME_STATES.FINALE_CAKE_CUT:
      return GAME_STATES.FINALE_SCRAPBOOK;
    default:
      return GAME_STATES.FINALE_SCRAPBOOK;
  }
}

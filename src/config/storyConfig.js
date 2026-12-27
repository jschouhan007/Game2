import polaroidBlossom from '../assets/images/museum_blossom_walk_1798198424236.jpg';
import polaroidCafe from '../assets/images/museum_cozy_cafe_1798198422210.jpg';
import polaroidLanterns from '../assets/images/museum_floating_lanterns_1798198426017.jpg';
import polaroidGolden from '../assets/images/museum_golden_hour_1798198422096.jpg';
import polaroidLavender from '../assets/images/museum_lavender_picnic_1798198423546.jpg';
import polaroidSparklers from '../assets/images/museum_sparklers_night_1798198423927.jpg';
import guideAvatarImg from '../assets/images/guide_avatar_1798196561312.jpg';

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
  PHOTO_MODE: 'PHOTO_MODE',
  TRAIN_BOARDING: 'TRAIN_BOARDING',
  MAP_TRAVEL: 'MAP_TRAVEL',
  FINALE_EXCUSES: 'FINALE_EXCUSES',
  FINALE_HUG: 'FINALE_HUG',
  FINALE_CAKE_BLOW: 'FINALE_CAKE_BLOW',
  FINALE_CAKE_CUT: 'FINALE_CAKE_CUT',
  FINALE_SCRAPBOOK: 'FINALE_SCRAPBOOK',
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
      townRadius: 44,
      bounds: { minX: -46, maxX: 46, minZ: -54, maxZ: 46 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: 0, z: 12.2 },
      stationPos: { x: 0, z: -48 },
      geo: { lat: 22.69, lon: 74.95 },
      objective: 'Seek Radha Krishna’s birthday blessings, feed fish at Gurudwara Sarovar, visit the park, then catch the Indore bus north!',
      nextCityId: 'indore',
      landmarks: [
        { type: 'betma_mandir', x: -23, z: -18, rotY: Math.atan2(23, 18), name: 'Kundeshwar Mahadev Mandir' },
        { type: 'heritage_chhatri', x: -13, z: -29, rotY: Math.atan2(13, 29), name: 'Betma Heritage Chhatri' },
        { type: 'radha_krishna_temple', x: -29, z: 2, rotY: Math.atan2(29, -2), name: 'Radha Krishna Temple' },
        { type: 'mp_cottage', x: -21, z: 22, rotY: Math.atan2(21, -22), name: 'Jeetu’s Cottage' },
        { type: 'gurudwara_betma', x: 0, z: 30, rotY: Math.PI, name: 'Gurudwara Betma Sahib & Sarovar' },
        { type: 'pasture_gate', x: 21, z: 21, rotY: Math.atan2(-21, -21), name: 'Village Pasture Gate' },
        { type: 'childrens_park', x: 30, z: 1, rotY: Math.atan2(-30, -1), name: 'Betma Children’s Park' },
        { type: 'chai_stall', x: 22, z: -18, rotY: Math.atan2(-22, 18), name: 'Betma Chai & Poha Stall' },
      ],
      npcs: [
        {
          id: 'raju',
          name: 'Raju Chaiwala',
          role: 'Tea Stall Master',
          shopName: 'Betma Chai & Poha Stall',
          x: 17.5,
          z: -14.0,
          rotY: Math.atan2(-17.5, 14.0),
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
          giftQuote: 'Happy Birthday, Jeetu! Jaiuu woke up extra early and told me to hand you this steaming kulhad chai and Indori poha with extra sev as your birthday present — on his tab!',
          dialogue: [
            {
              speaker: 'Raju Chaiwala',
              text: 'Happy Birthday, Jeetu! Arre, Jaiuu just sprinted past the Radha Krishna Temple and Children’s Park juggling poha plates!',
            },
            {
              speaker: 'Jeetu',
              text: 'Classic Jaiuu! Where did he run off to?',
            },
            {
              speaker: 'Raju Chaiwala',
              text: 'Take aashirwaad at Radha Krishna Temple, feed the fish at the Gurudwara square sarovar, meet the cow, then catch the Indore bus north!',
            },
          ],
        },
        {
          id: 'jeetu_cow',
          name: 'Jeetu the Cow',
          role: 'Soon-to-be Loyal Sidekick',
          x: 16.5,
          z: 16.5,
          rotY: Math.atan2(-16.5, -16.5),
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
        { id: 'betma_tnt_1', type: 'tnt', x: -13.5, z: -13.5 },
        { id: 'betma_tnt_2', type: 'tnt', x: 13.5, z: 13.5 },
      ],
      chests: [
        { id: 'betma_chest_1', kind: 'ornate', x: -16.5, z: -9.2, reward: 'Vintage Birthday Pin', bonusCupcakes: 3 },
        { id: 'betma_chest_2', kind: 'gilded', x: -16.5, z: 14.0, reward: 'Cow Bell Charm', bonusCupcakes: 5 },
      ],
      cupcakePts: [
        [0, 10.5], [7.5, 7.5], [10.8, 0], [7.5, -7.5], [0, -10.8], [-7.5, -7.5], [-10.8, 0], [-7.5, 7.5],
      ],
      stickyNotes: [
        { id: 'note_betma_1', x: -24.5, z: 14.5, tag: 'Betma · Cottage Lane', text: '“Note #1: If you find a very dramatic spotted cow… do NOT blame me for her name. Happy Birthday!! — Jaiuu”', bonusCupcakes: 3 },
        { id: 'note_betma_2', x: 18.0, z: -26.0, tag: 'Betma · Heritage Path', text: '“Note #2: Betma poha hits different, right? Eat fast before I steal all the sev on top! — Jaiuu”', bonusCupcakes: 3 },
      ],
      trainLine: 'AC Express Bus · Betma → Indore',
    },
    {
      id: 'indore',
      act: 2,
      name: 'Indore',
      region: 'Madhya Pradesh',
      timeLabel: 'Bright Afternoon',
      mood: 'bright_afternoon',
      transportType: 'train',
      townRadius: 44,
      bounds: { minX: -46, maxX: 46, minZ: -54, maxZ: 46 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: 0, z: 12.2 },
      stationPos: { x: 0, z: -48 },
      geo: { lat: 22.88, lon: 76.25 },
      objective: 'Explore Rajwada, Kanch Mandir, Gandhi Hall, 56 Dukan & the Children’s Park, then board BDAY EXP north!',
      nextCityId: 'khandwa',
      landmarks: [
        { type: 'rajwada', x: -23, z: -18, rotY: Math.atan2(23, 18), name: 'Rajwada Palace' },
        { type: 'heritage_chhatri', x: -13, z: -29, rotY: Math.atan2(13, 29), name: 'Chhatri Bagh Pavilion' },
        { type: 'kanch_mandir', x: -29, z: 2, rotY: Math.atan2(29, -2), name: 'Kanch Mandir Pavilion' },
        { type: 'sarafa_arch', x: -21, z: 21, rotY: Math.atan2(21, -21), name: 'Sarafa Bazaar Arch' },
        { type: 'dukan_56', x: 0, z: 30, rotY: Math.PI, name: '56 Dukan Food Street' },
        { type: 'mp_cottage', x: 21, z: 21, rotY: Math.atan2(-21, -21), name: 'Indore Courtyard' },
        { type: 'childrens_park', x: 30, z: 1, rotY: Math.atan2(-30, -1), name: 'Indore Children’s Park' },
        { type: 'gandhi_hall', x: 22, z: -18, rotY: Math.atan2(-22, 18), name: 'Gandhi Hall Clock Tower' },
      ],
      npcs: [
        {
          id: 'indore_chef',
          name: '56 Dukan Chaat Chef',
          role: 'Master of Sev & Bhutte Ka Kees',
          shopName: '56 Dukan Food Street',
          x: 0,
          z: 23.0,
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
          giftQuote: 'Happy Birthday! Jaiuu paid in advance and begged me to pack the crispiest 56 Dukan sev chaat and bhutte ka kees as a surprise birthday gift for you!',
          dialogue: [
            {
              speaker: '56 Dukan Chaat Chef',
              text: 'Aha! Birthday girl! A nervous guy in a huge hoodie ordered five plates of hot dog and extra Ratlami sev right here facing the fountain.',
            },
            {
              speaker: 'Jeetu',
              text: 'Definitely Jaiuu. Did he leave a clue?',
            },
            {
              speaker: '56 Dukan Chaat Chef',
              text: 'He muttered about heading home to Khandwa for hot desi-ghee jalebis! Follow the north avenue to Indore Jn. for the BDAY EXP.',
            },
          ],
        },
        {
          id: 'sarafa_halwai',
          name: 'Sarafa Halwai Ji',
          role: 'Night Bazaar Sweet Master',
          shopName: 'Sarafa Bazaar Arch',
          x: -16.0,
          z: 16.0,
          rotY: Math.atan2(16.0, -16.0),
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
              text: 'Enjoy that warm malpua! Sarafa Bazaar stays twinkling all night for real foodies like you and Jaiuu.',
            },
          ],
        },
      ],
      hazards: [
        { id: 'indore_tnt_1', type: 'tnt', x: 14, z: 12 },
      ],
      chests: [
        { id: 'indore_chest_1', kind: 'ornate', x: -16.5, z: -9.5, reward: 'Indori Sev Packet', bonusCupcakes: 4 },
        { id: 'indore_chest_2', kind: 'gilded', x: 16.5, z: -9.5, reward: 'Golden Rajwada Keychain', bonusCupcakes: 6 },
      ],
      cupcakePts: [
        [0, 10.5], [7.5, 7.5], [10.8, 0], [7.5, -7.5], [0, -10.8], [-7.5, -7.5], [-10.8, 0], [-7.5, 7.5],
      ],
      stickyNotes: [
        { id: 'note_indore_1', x: -23.5, z: -8.5, tag: 'Indore · Rajwada Corner', text: '“Note #3: Counted how many times you said ‘just one more photo’ at Rajwada? Still zero compared to last year! — Jaiuu”', bonusCupcakes: 4 },
        { id: 'note_indore_2', x: 15.5, z: 24.5, tag: 'Indore · Courtyard Walk', text: '“Note #4: Ordered extra Ratlami sev for you… then ate it myself on the train to Khandwa. oops lol — Jaiuu”', bonusCupcakes: 4 },
      ],
      trainLine: 'BDAY EXP · Indore → Khandwa',
    },
    {
      id: 'khandwa',
      act: 3,
      name: 'Khandwa',
      region: 'Jaiuu’s Hometown, MP',
      timeLabel: 'Warm Sunset',
      mood: 'warm_sunset',
      transportType: 'train',
      townRadius: 44,
      bounds: { minX: -46, maxX: 46, minZ: -54, maxZ: 46 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: 0, z: 12.2 },
      stationPos: { x: 0, z: -48 },
      geo: { lat: 21.62, lon: 76.68 },
      objective: 'Explore Ghanta Ghar, Kishore Memorial, Lala Ji Jalebi Bhandar & the Children’s Park for the big twist!',
      nextCityId: 'jalandhar',
      landmarks: [
        { type: 'ghanta_ghar', x: -23, z: -18, rotY: Math.atan2(23, 18), name: 'Ghanta Ghar 1884' },
        { type: 'heritage_chhatri', x: -13, z: -29, rotY: Math.atan2(13, 29), name: 'Nagchun Pavilion' },
        { type: 'kishore_memorial', x: -29, z: 2, rotY: Math.atan2(29, -2), name: 'Kishore Kumar Memorial' },
        { type: 'dadaji_darbar', x: -21, z: 21, rotY: Math.atan2(21, -21), name: 'Dadaji Dhuniwale Darbar' },
        { type: 'jalebi_shop', x: 0, z: 30, rotY: Math.PI, name: 'Lala Ji Jalebi Bhandar' },
        { type: 'gauri_kunj', x: 21, z: 21, rotY: Math.atan2(-21, -21), name: 'Gauri Kunj Auditorium' },
        { type: 'childrens_park', x: 30, z: 1, rotY: Math.atan2(-30, -1), name: 'Khandwa Children’s Park' },
        { type: 'mp_cottage', x: 22, z: -18, rotY: Math.atan2(-22, 18), name: 'Khandwa Courtyard' },
      ],
      npcs: [
        {
          id: 'lala_ji',
          name: 'Lala Ji Jalebiwala',
          role: 'Sweet Shop Legend',
          shopName: 'Lala Ji Jalebi Bhandar',
          x: 0,
          z: 23.0,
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
          giftQuote: 'Happy Birthday beta! Jaiuu ran straight to my kadhai earlier and said, “Make a golden box of your freshest desi-ghee jalebis and give it to Jeetu as her birthday gift!”',
          dialogue: [
            {
              speaker: 'Lala Ji Jalebiwala',
              text: 'Namaste beta! Grab a hot crispy jalebi straight from the brass tray. Wait—looking for Jaiuu?',
            },
            {
              speaker: 'Jeetu',
              text: 'YES! Isn’t this his hometown? Is he hiding behind the kadhai?',
            },
            {
              speaker: 'Lala Ji Jalebiwala',
              text: 'PLOT TWIST! He whispered “tell Jeetu I went North for the BIG surprise!” He boarded the northbound Express all the way to JALANDHAR, Punjab!',
            },
            {
              speaker: 'Jeetu',
              text: 'JALANDHAR?! Oh, he is SO getting chased by two Jeetus now. Let’s go, Moo Squad!',
            },
          ],
        },
      ],
      hazards: [
        { id: 'khandwa_tnt_1', type: 'tnt', x: -13, z: -13 },
        { id: 'khandwa_tnt_2', type: 'tnt', x: 13.5, z: -13 },
      ],
      chests: [
        { id: 'khandwa_chest_1', kind: 'ornate', x: -16.5, z: 8.5, reward: 'Warm Jalebi Box', bonusCupcakes: 5 },
        { id: 'khandwa_chest_2', kind: 'gilded', x: 16.5, z: 8.5, reward: 'Northbound Express Ticket', bonusCupcakes: 6 },
      ],
      cupcakePts: [
        [0, 10.5], [7.5, 7.5], [10.8, 0], [7.5, -7.5], [0, -10.8], [-7.5, -7.5], [-10.8, 0], [-7.5, 7.5],
      ],
      stickyNotes: [
        { id: 'note_khandwa_1', x: -24.0, z: 12.0, tag: 'Khandwa · Kishore Lane', text: '“Note #5: Cue dramatic Kishore Kumar song! You almost caught me in my own hometown. — Jaiuu”', bonusCupcakes: 4 },
        { id: 'note_khandwa_2', x: 18.0, z: -24.0, tag: 'Khandwa · Courtyard Gate', text: '“Note #6: If the cow is wearing sunglasses now, take a picture immediately!! — Jaiuu”', bonusCupcakes: 4 },
      ],
      trainLine: 'BDAY EXP · Khandwa → Jalandhar',
    },
    {
      id: 'jalandhar',
      act: 4,
      name: 'Jalandhar',
      region: 'Punjab',
      timeLabel: 'Festive Twilight',
      mood: 'festive_twilight',
      transportType: 'train',
      townRadius: 44,
      bounds: { minX: -46, maxX: 46, minZ: -54, maxZ: 46 },
      groundY: 0,
      hasHazards: true,
      spawn: { x: 0, z: 12.2 },
      stationPos: { x: 0, z: -48 },
      geo: { lat: 31.42, lon: 75.35 },
      objective: 'Explore Devi Talab Mandir, Jang-e-Azadi Minar, St. Mary’s, Rangla Punjab Haveli & the Children’s Park!',
      nextCityId: 'eastwood',
      landmarks: [
        { type: 'jalandhar_junction', x: -23, z: -18, rotY: Math.atan2(23, 18), name: 'Jalandhar Heritage Hall' },
        { type: 'heritage_chhatri', x: -13, z: -29, rotY: Math.atan2(13, 29), name: 'Company Bagh Chhatri' },
        { type: 'jang_azadi', x: -29, z: 2, rotY: Math.atan2(29, -2), name: 'Jang-e-Azadi Minar' },
        { type: 'st_marys', x: -21, z: 21, rotY: Math.atan2(21, -21), name: 'St. Mary’s Cathedral' },
        { type: 'haveli', x: 0, z: 30, rotY: Math.PI, name: 'Rangla Punjab Haveli' },
        { type: 'mp_cottage', x: 21, z: 21, rotY: Math.atan2(-21, -21), name: 'Punjabi Courtyard' },
        { type: 'childrens_park', x: 30, z: 1, rotY: Math.atan2(-30, -1), name: 'Jalandhar Children’s Park' },
        { type: 'devi_talab', x: 22, z: -18, rotY: Math.atan2(-22, 18), name: 'Devi Talab Mandir' },
      ],
      npcs: [
        {
          id: 'haveli_host',
          name: 'Haveli Host',
          role: 'Warm Punjabi Welcomer',
          shopName: 'Rangla Punjab Haveli',
          x: 0,
          z: 23.0,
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
          giftQuote: 'Sat Sri Akal, birthday queen! Jaiuu specifically told us to hand you our tallest creamy kulhad lassi topped with malai and pistachios as a birthday present!',
          dialogue: [
            {
              speaker: 'Haveli Host',
              text: 'Sat Sri Akal, birthday queen! Oh ho, the grand finale is right nearby—Jaiuu is setting up warm lights down at Eastwood Village off GT Road!',
            },
            {
              speaker: 'Jeetu',
              text: 'Finally! No more crossing states?',
            },
            {
              speaker: 'Haveli Host',
              text: 'No traps, no TNT ahead—just cozy espresso cafés, a glowing circular garden, a peaceful temple, and your birthday cake!',
            },
          ],
        },
      ],
      hazards: [
        { id: 'jal_tnt_1', type: 'tnt', x: 13.5, z: -13 },
      ],
      chests: [
        { id: 'jal_chest_1', kind: 'ornate', x: -16.5, z: 8.5, reward: 'Phulkari Ribbon', bonusCupcakes: 5 },
        { id: 'jal_chest_2', kind: 'gilded', x: 16.5, z: 8.5, reward: 'VIP Birthday Pass', bonusCupcakes: 7 },
      ],
      cupcakePts: [
        [0, 10.5], [7.5, 7.5], [10.8, 0], [7.5, -7.5], [0, -10.8], [-7.5, -7.5], [-10.8, 0], [-7.5, 7.5],
      ],
      stickyNotes: [
        { id: 'note_jal_1', x: -24.5, z: -10.5, tag: 'Jalandhar · Minar Path', text: '“Note #7: Almost there, birthday queen! Promise I actually saved the best cake slice for you. — Jaiuu”', bonusCupcakes: 5 },
        { id: 'note_jal_2', x: 24.5, z: 14.5, tag: 'Jalandhar · Park Path', text: '“Note #8: Check out the twinkling lights ahead at Eastwood Village. No traps, just vibes! — Jaiuu”', bonusCupcakes: 5 },
      ],
      trainLine: 'BDAY EXP · Jalandhar → Eastwood Village',
    },
    {
      id: 'eastwood',
      act: 5,
      name: 'Eastwood Village',
      region: 'Jalandhar Finale',
      timeLabel: 'Starry Night Courtyard',
      mood: 'starry_night_fairy_lights',
      townRadius: 42,
      bounds: { minX: -44, maxX: 44, minZ: -44, maxZ: 44 },
      groundY: 0,
      hasHazards: false,
      spawn: { x: 0, z: 19.5 },
      stationPos: null,
      geo: { lat: 30.88, lon: 76.25 },
      objective: 'Visit Eastwood Temple & Children’s Park, then stroll beneath the fairy lights to the central Birthday Gazebo!',
      nextCityId: null,
      finaleGazebo: { x: 0, z: 0 },
      landmarks: [
        { type: 'eastwood_arch', x: 0, z: 26, rotY: Math.PI, name: 'Eastwood Village Grand Arch' },
        { type: 'eastwood_temple', x: -26, z: 12, rotY: Math.atan2(26, -12), name: 'Eastwood Mandir' },
        { type: 'greko_espresso', x: -25, z: -10, rotY: Math.atan2(25, 10), name: 'Greko Espresso Bar' },
        { type: 'artisan_bakery', x: -17, z: -24, rotY: Math.atan2(17, 24), name: 'Artisan Bakery' },
        { type: 'heritage_chhatri', x: 0, z: -29, rotY: 0, name: 'Eastwood Pavilion' },
        { type: 'mp_cottage', x: 17, z: -24, rotY: Math.atan2(-17, 24), name: 'Eastwood Villa' },
        { type: 'coffee_bean', x: 25, z: -10, rotY: Math.atan2(-25, 10), name: 'Coffee Bean & Tea Leaf' },
        { type: 'childrens_park', x: 27, z: 12, rotY: Math.atan2(-27, -12), name: 'Eastwood Children’s Park' },
        { type: 'birthday_gazebo', x: 0, z: 0, rotY: 0, name: 'Starry Birthday Gazebo' },
      ],
      npcs: [
        {
          id: 'greko_barista',
          name: 'Barista Maya',
          role: 'Head Espresso Artist',
          shopName: 'Greko Espresso Bar',
          x: -18.8,
          z: -7.5,
          rotY: Math.atan2(18.8, 7.5),
          tint: '#1e3a5f',
          turban: '#3b2416',
          pantColor: '#25262e',
          apronColor: '#3f2e24',
          hatStyle: 'barista',
          isFemale: true,
          giftDish: 'espresso',
          giftItem: {
            name: 'Greko Iced Caramel Espresso',
            buff: 'both',
            buffDuration: 15,
            bonusCupcakes: 4,
            buffLabel: 'Speed + Jump (15s)',
          },
          giftQuote: 'Happy Birthday, Jeetu! Jaiuu came by earlier and said, “Give her our smoothest iced caramel espresso on me — she’s earned it after crossing five cities!”',
          dialogue: [
            {
              speaker: 'Barista Maya',
              text: 'Hope you love that espresso! Jaiuu is waiting right under the twinkling fairy lights at the central gazebo!',
            },
          ],
        },
        {
          id: 'bakery_chef',
          name: 'Chef Aarav',
          role: 'Artisan Pastry Chef',
          shopName: 'Artisan Bakery',
          x: -12.8,
          z: -18.2,
          rotY: Math.atan2(12.8, 18.2),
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
          giftQuote: 'Happy Birthday! Jaiuu picked out our flakiest berry cream pastry himself and made me promise to hand it straight to you as a birthday treat!',
          dialogue: [
            {
              speaker: 'Chef Aarav',
              text: 'Baked warm just minutes ago! Enjoy every flaky bite before you head to the gazebo cake cutting!',
            },
          ],
        },
        {
          id: 'coffeebean_barista',
          name: 'Barista Kabir',
          role: 'Cold Brew & Shake Specialist',
          shopName: 'Coffee Bean & Tea Leaf',
          x: 18.8,
          z: -7.5,
          rotY: Math.atan2(-18.8, 7.5),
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
          giftQuote: 'Happy Birthday, superstar! Jaiuu left a note right behind the espresso machine: “Hand Jeetu a thick chocolate hazelnut shake with extra whipped cream as my birthday gift!”',
          dialogue: [
            {
              speaker: 'Barista Kabir',
              text: 'Cheers! Every café in Eastwood Village was in on Jaiuu’s birthday surprise for you tonight!',
            },
          ],
        },
      ],
      hazards: [],
      chests: [],
      cupcakePts: [
        [0, 11.2], [8.5, 8.5], [11.2, 0], [8.5, -8.5], [-8.5, -8.5], [-11.2, 0], [-8.5, 8.5],
      ],
      stickyNotes: [
        { id: 'note_east_1', x: 18.0, z: -14.5, tag: 'Eastwood · Café Strip', text: '“Note #9: Snap one last selfie with the fairy lights before walking into the Gazebo! — Jaiuu”', bonusCupcakes: 5 },
        { id: 'note_east_2', x: -16.5, z: 16.0, tag: 'Eastwood · Mandir Lane', text: '“Note #10: Thank you for finding me across five cities. Happy Birthday, Jeetu!! — Jaiuu”', bonusCupcakes: 5 },
      ],
      trainLine: 'Final Destination',
    },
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
      // Pond is at local (0, +6.4); with rotY=PI at (0,30) it sits around world (0, 23.6)
      const ry = lm.rotY || 0;
      const pondX = lm.x + 6.4 * Math.sin(ry);
      const pondZ = (lm.z || 0) + 6.4 * Math.cos(ry);
      const dPond = Math.hypot(playerPos.x - pondX, playerPos.z - pondZ);
      if (dPond < 8.6 && dPond > 2.2) {
        closest = {
          kind: 'sarovar',
          id: `sarovar_${city.id}`,
          label: 'Feed Fish / Watch Sarovar',
          target: { x: pondX, z: pondZ, lm },
        };
      }
    } else if (lm.type === 'radha_krishna_temple' || lm.type === 'eastwood_temple') {
      const dTemple = Math.hypot(playerPos.x - lm.x, playerPos.z - (lm.z || 0));
      if (dTemple < 8.5) {
        closest = {
          kind: 'temple',
          id: `temple_${lm.type}`,
          label: lm.type === 'radha_krishna_temple' ? 'Take Aashirwaad (Radha Krishna)' : 'Take Aashirwaad (Eastwood Mandir)',
          target: { x: lm.x, z: lm.z || 0, lm },
        };
      }
    } else if (lm.type === 'childrens_park') {
      const dPark = Math.hypot(playerPos.x - lm.x, playerPos.z - (lm.z || 0));
      if (dPark < 7.6) {
        closest = {
          kind: 'park_ride',
          id: `park_${city.id}`,
          label: 'Ride the Merry-Go-Round',
          target: { x: lm.x, z: lm.z || 0, lm },
        };
      }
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

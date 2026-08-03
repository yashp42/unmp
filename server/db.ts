import {
  Artist,
  Album,
  Track,
  Sample,
  LoreEntry,
  Theory,
  Curator,
  FeltState,
  ConnectionNode,
  ConnectionEdge,
  Transition,
  Comment,
  User,
  Collection
} from '../src/types.js';

export const db = {
  artists: [
    {
      id: 'frank-ocean',
      name: 'Frank Ocean',
      scene: 'Alt-R&B / Odd Future',
      era: '2010s–Present',
      tagline: 'Master of fractured memory, pitch-shifted identity, and impressionistic storytelling.',
      bio: 'Christopher Francis Ocean emerged from the New Orleans R&B songwriting circuit and the Los Angeles Odd Future collective to redefine modern pop narrative structure.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/882155c08dc31d6464d6d580083c968c/1000x1000-000000-80-0-0.jpg',
      aliases: ['Christopher Breaux', 'Lonny Breaux']
    },
    {
      id: 'kendrick-lamar',
      name: 'Kendrick Lamar',
      scene: 'Conscious West Coast Rap',
      era: '2010s–Present',
      tagline: 'Compton cartographer and Pulitzer-winning lyricist unpacking survivor guilt and systemic history.',
      bio: 'Kendrick Lamar Duckworth transformed Compton history into conceptual hip-hop literature with cinematic sequencing and polyphonic vocal personas.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/be0a7c550567f4af0ed202d7235b74d6/1000x1000-000000-80-0-0.jpg',
      aliases: ['K.Dot', 'Kung Fu Kenny', 'Oklama']
    },
    {
      id: 'radiohead',
      name: 'Radiohead',
      scene: 'Oxfordshire Art Rock / Electronic',
      era: '1990s–Present',
      tagline: 'Architects of technological paranoia, orchestral warmth, and radical distribution experiments.',
      bio: 'Formed in Abingdon, Oxfordshire, Radiohead evolved from 90s guitar rock into electronica, jazz-infused art rock, and boundary-pushing album sequencing.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/96b688020014a21cb80a0268b90287f5/1000x1000-000000-80-0-0.jpg',
      aliases: ['On A Friday']
    },
    {
      id: 'tyler-the-creator',
      name: 'Tyler, The Creator',
      scene: 'Odd Future / Neo-Soul Hip-Hop',
      era: '2010s–Present',
      tagline: 'Auteur producer blending synth-pop chord progressions with theatrical alter egos.',
      bio: 'Tyler Okonma built an empire from DIY skateboard web culture into Grammy-winning auteur productions spanning Igor, Call Me If You Get Lost, and Chromakopia.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/5eceecd683beab6dd901a7931294a121/1000x1000-000000-80-0-0.jpg',
      aliases: ['Igor', 'Wolf Haley', 'Tyler Baudelaire']
    },
    {
      id: 'sza',
      name: 'SZA',
      scene: 'TDE / Contemporary R&B',
      era: '2010s–Present',
      tagline: 'Raw conversational intimate disclosures framed by voicemail interludes and guitar arpeggios.',
      bio: 'Solána Imani Rowe made vulnerability a genre with Ctrl and SOS, dissecting romantic anxiety and 20-something drift.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/8ced041da2bed70d5715f0860956169b/1000x1000-000000-80-0-0.jpg',
      aliases: ['Solána Rowe']
    },
    {
      id: 'mf-doom',
      name: 'MF DOOM',
      scene: 'Underground Hip-Hop / East Coast',
      era: '1990s–2020',
      tagline: 'The metal-faced villain with non-rhyming rhymes and Saturday morning cartoon sample chops.',
      bio: 'Daniel Dumile reinvented himself as MF DOOM following the death of his brother Subroc, creating the most intricate rhyming scheme in hip-hop history.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/7dc35cb3ac1a39d02ddad6b153b473dc/1000x1000-000000-80-0-0.jpg',
      aliases: ['Zev Love X', 'Viktor Vaughn', 'King Geedorah', 'Daniel Dumile']
    },
    {
      id: 'phoebe-bridgers',
      name: 'Phoebe Bridgers',
      scene: 'Indie Folk / Boygenius',
      era: '2010s–Present',
      tagline: 'Dry humor, apocalyptic imagery, and double-tracked whisper vocals.',
      bio: 'Phoebe Bridgers captured millennial existential dread through vivid specific details, brass fanfares, and cathartic screaming closers.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/aaf9a93b5b4dc7a2368d375201cc58e1/1000x1000-000000-80-0-0.jpg',
      aliases: ['Better Oblivion Community Center']
    },
    {
      id: 'lorde',
      name: 'Lorde',
      scene: 'New Zealand Art Pop',
      era: '2010s–Present',
      tagline: 'Synesthetic pop chronicler of suburban youth, house parties, and fluorescent heartbreak.',
      bio: 'Ella Yelich-O’Connor burst into global consciousness at 16 with Pure Heroine and created the definitive house-party breakup concept record Melodrama with Jack Antonoff.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/a0d7a8d43d6d5736529374fabd9336a2/1000x1000-000000-80-0-0.jpg',
      aliases: ['Ella Yelich-O’Connor']
    },
    {
      id: 'burial',
      name: 'Burial',
      scene: 'UK Dubstep / Future Garage',
      era: '2000s–Present',
      tagline: 'Hauntological crackle, rain-soaked South London alleyways, and pitch-bent vinyl vocal chops.',
      bio: 'William Bevan recorded Untrue anonymously in audio editor software without a grid, capturing the ghost of rave culture in early morning bus rides.',
      image_url: 'https://cdn-images.dzcdn.net/images/artist/ab8b6deb1d780a6a4b90118b98ea7ac0/1000x1000-000000-80-0-0.jpg',
      aliases: ['William Bevan']
    }
  ] as Artist[],

  albums: [
    {
      id: 'blonde',
      title: 'Blonde',
      artist_id: 'frank-ocean',
      artist_name: 'Frank Ocean',
      year: 2016,
      universe_tagline: 'memory as a hall of mirrors',
      color: '#f5e6b3',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg',
      motifs: ['unspoken love', 'summer rot', 'the highway', 'the church', 'the duplicated self'],
      tracks: ['nikes', 'ivy', 'pink-plus-white', 'nights', 'white-ferrari', 'seigfried', 'futura-free']
    },
    {
      id: 'to-pimp-a-butterfly',
      title: 'To Pimp A Butterfly',
      artist_id: 'kendrick-lamar',
      artist_name: 'Kendrick Lamar',
      year: 2015,
      universe_tagline: 'the caterpillar in the cocoon reciting a poem to 2Pac',
      color: '#3b2e1f',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg',
      motifs: ['institutional guilt', 'free jazz', 'institutional walls', 'lucy', 'the poem'],
      tracks: ['wesleys-theory', 'king-kunta', 'these-walls', 'u', 'alright', 'how-much-a-dollar-cost', 'mortal-man']
    },
    {
      id: 'in-rainbows',
      title: 'In Rainbows',
      artist_id: 'radiohead',
      artist_name: 'Radiohead',
      year: 2007,
      universe_tagline: 'the warmth of a room you have decided not to leave',
      color: '#c45b2e',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg',
      motifs: ['polyrhythms', 'domestic sanctuary', 'mortal ecstasy', 'pay-what-you-want'],
      tracks: ['15-step', 'bodysnatchers', 'nude', 'weird-fishes', 'reckoner', 'videotape']
    },
    {
      id: 'igor',
      title: 'IGOR',
      artist_id: 'tyler-the-creator',
      artist_name: 'Tyler, The Creator',
      year: 2019,
      universe_tagline: 'falling in love is a horror film in pastel suits',
      color: '#e84c8a',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6f/e3/09/6fe30938-89fb-e4ae-d67a-648746c26db1/196871668248.jpg/1000x1000bb.jpg',
      motifs: ['pitched vocals', 'blonde wig', 'unrequited obsession', 'synth distortion'],
      tracks: ['earfquake', 'new-magic-wand', 'a-boy-is-a-gun', 'gone-gone-thank-you']
    },
    {
      id: 'ctrl',
      title: 'Ctrl',
      artist_id: 'sza',
      artist_name: 'SZA',
      year: 2017,
      universe_tagline: 'older women voicemails as emotional guardrails in messy 20s',
      color: '#8fb89c',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a2/bc/ad/a2bcad46-b389-4be1-8bac-5a0959b0b8e4/886446548449.jpg/1000x1000bb.jpg',
      motifs: ['grandma voicemails', 'low self-esteem', 'side chick blues', 'raw acoustic guitars'],
      tracks: ['supermodel', 'drew-barrymore', 'love-galore', 'the-weekend', '20-something']
    },
    {
      id: 'madvillainy',
      title: 'Madvillainy',
      artist_id: 'mf-doom',
      artist_name: 'MF DOOM',
      year: 2004,
      universe_tagline: 'a comic strip villain holding a microphone like a smoking gun',
      color: '#717568',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/18/b4/9a/18b49ad5-6407-7169-27f4-d1c8bcb5504b/s05.nqwebndj.jpg/1000x1000bb.jpg',
      motifs: ['accordion chops', 'obscure vinyl', 'two-minute tracks', 'mask aesthetics'],
      tracks: ['accordion', 'meat-grinder', 'americas-most-blunted', 'all-caps']
    },
    {
      id: 'punisher',
      title: 'Punisher',
      artist_id: 'phoebe-bridgers',
      artist_name: 'Phoebe Bridgers',
      year: 2020,
      universe_tagline: 'skeleton suits, alien landings, and screaming at the end of the world',
      color: '#2a3d45',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/5a/5d/1f/5a5d1fde-7f6f-9997-3bca-d75f1e799464/656605154565.jpg/1000x1000bb.jpg',
      motifs: ['ghost stories', 'elliott smith devotion', 'apocalyptic brass', 'disassociation'],
      tracks: ['garden-song', 'kyoto', 'punisher-track', 'i-know-the-end']
    },
    {
      id: 'melodrama',
      title: 'Melodrama',
      artist_id: 'lorde',
      artist_name: 'Lorde',
      year: 2017,
      universe_tagline: 'a single house party analyzed like an ancient Greek tragedy',
      color: '#2b3a67',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/58/11/b1/5811b172-e180-25a6-69e6-4385fbbfb5dc/17UM1IM02207.rgb.jpg/1000x1000bb.jpg',
      motifs: ['fluorescent lights', 'house parties', 'sobering up', 'clean chorus cuts'],
      tracks: ['green-light', 'liability', 'supercut']
    },
    {
      id: 'untrue',
      title: 'Untrue',
      artist_id: 'burial',
      artist_name: 'Burial',
      year: 2007,
      universe_tagline: 'rain on a night bus window in South London',
      color: '#1a1d20',
      cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9d/0f/1c/9d0f1c2b-2fae-d8ac-3920-ce9ec5bc85b5/7982.jpg/1000x1000bb.jpg',
      motifs: ['vinyl crackle', 'pitched metal gear samples', 'night bus', 'future garage'],
      tracks: ['archangel', 'near-dark']
    }
  ] as Album[],

  tracks: [
    { id: 'nikes', title: 'Nikes', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '5:14', duration_seconds: 314, key_line: "These bitches want Nikes, they want the real ones.", lore_count: 12 },
    { id: 'ivy', title: 'Ivy', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '4:09', duration_seconds: 249, key_line: "I thought that I was dreaming when you said you loved me.", lore_count: 18 },
    { id: 'pink-plus-white', title: 'Pink + White', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '3:04', duration_seconds: 184, key_line: "If you could log it in your mind, you'd know that it was real.", lore_count: 9 },
    { id: 'nights', title: 'Nights', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '5:07', duration_seconds: 307, key_line: "Every night fucks up the day, every day fucks up the night.", lore_count: 34 },
    { id: 'white-ferrari', title: 'White Ferrari', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '4:08', duration_seconds: 248, key_line: "I'm sure we're taller in another dimension.", lore_count: 22 },
    { id: 'seigfried', title: 'Seigfried', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '5:34', duration_seconds: 334, key_line: "I'd rather live in jail than live in a suburban home.", lore_count: 15 },
    { id: 'futura-free', title: 'Futura Free', album_id: 'blonde', artist_id: 'frank-ocean', artist_name: 'Frank Ocean', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/8d/76/23/8d76234b-5101-fa9b-58b3-5e17645d5b05/00602527744209.rgb.jpg/1000x1000bb.jpg', duration: '9:24', duration_seconds: 564, key_line: "I ain't on no album, I ain't on no radio, I'm just a guy.", lore_count: 11 },

    { id: 'wesleys-theory', title: "Wesley's Theory", album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '4:47', duration_seconds: 287, key_line: "When I get signed, homie, I'mma buy a strap.", lore_count: 16 },
    { id: 'king-kunta', title: 'King Kunta', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '3:54', duration_seconds: 234, key_line: "I got a bone to pick, I don't want no monkey mouth motherfucker sittin' on my throne.", lore_count: 14 },
    { id: 'these-walls', title: 'These Walls', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '5:00', duration_seconds: 300, key_line: "If these walls could talk, they'd tell me to swim good.", lore_count: 10 },
    { id: 'u', title: 'u', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '4:28', duration_seconds: 268, key_line: "Loving you is complicated, I place the blame on you.", lore_count: 21 },
    { id: 'alright', title: 'Alright', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '3:39', duration_seconds: 219, key_line: "N****, we gon' be alright!", lore_count: 29 },
    { id: 'how-much-a-dollar-cost', title: 'How Much a Dollar Cost', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '4:21', duration_seconds: 261, key_line: "He looked at me and said, 'Know the answer to the question?'", lore_count: 13 },
    { id: 'mortal-man', title: 'Mortal Man', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', artist_name: 'Kendrick Lamar', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/1000x1000bb.jpg', duration: '12:07', duration_seconds: 727, key_line: "The caterpillar is a prisoner to the streets that conceived it.", lore_count: 27 },

    { id: '15-step', title: '15 Step', album_id: 'in-rainbows', artist_id: 'radiohead', artist_name: 'Radiohead', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg', duration: '3:57', duration_seconds: 237, key_line: "How come I end up where I started?", lore_count: 8 },
    { id: 'bodysnatchers', title: 'Bodysnatchers', album_id: 'in-rainbows', artist_id: 'radiohead', artist_name: 'Radiohead', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg', duration: '4:02', duration_seconds: 242, key_line: "I have no idea what I am talking about.", lore_count: 7 },
    { id: 'nude', title: 'Nude', album_id: 'in-rainbows', artist_id: 'radiohead', artist_name: 'Radiohead', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg', duration: '4:15', duration_seconds: 255, key_line: "Don't get any big ideas, they're not gonna happen.", lore_count: 15 },
    { id: 'weird-fishes', title: 'Weird Fishes / Arpeggi', album_id: 'in-rainbows', artist_id: 'radiohead', artist_name: 'Radiohead', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg', duration: '5:18', duration_seconds: 318, key_line: "I'd be crazy not to follow where you lead.", lore_count: 24 },
    { id: 'reckoner', title: 'Reckoner', album_id: 'in-rainbows', artist_id: 'radiohead', artist_name: 'Radiohead', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg', duration: '4:50', duration_seconds: 290, key_line: "In person, in person, in dedicated to all human beings.", lore_count: 11 },
    { id: 'videotape', title: 'Videotape', album_id: 'in-rainbows', artist_id: 'radiohead', artist_name: 'Radiohead', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/1000x1000bb.jpg', duration: '4:39', duration_seconds: 279, key_line: "This is my way of saying goodbye, 'cause I can't do it in person.", lore_count: 20 },

    { id: 'earfquake', title: 'EARFKAKE', album_id: 'igor', artist_id: 'tyler-the-creator', artist_name: 'Tyler, The Creator', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6f/e3/09/6fe30938-89fb-e4ae-d67a-648746c26db1/196871668248.jpg/1000x1000bb.jpg', duration: '3:10', duration_seconds: 190, key_line: "Don't leave, it's my fault.", lore_count: 12 },
    { id: 'new-magic-wand', title: 'NEW MAGIC WAND', album_id: 'igor', artist_id: 'tyler-the-creator', artist_name: 'Tyler, The Creator', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6f/e3/09/6fe30938-89fb-e4ae-d67a-648746c26db1/196871668248.jpg/1000x1000bb.jpg', duration: '3:15', duration_seconds: 195, key_line: "Please don't leave me, I can make her wanna disappear.", lore_count: 17 },
    { id: 'a-boy-is-a-gun', title: 'A BOY IS A GUN*', album_id: 'igor', artist_id: 'tyler-the-creator', artist_name: 'Tyler, The Creator', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6f/e3/09/6fe30938-89fb-e4ae-d67a-648746c26db1/196871668248.jpg/1000x1000bb.jpg', duration: '3:30', duration_seconds: 210, key_line: "You're dangerous, I can't be round you.", lore_count: 11 },
    { id: 'gone-gone-thank-you', title: 'GONE GONE / THANK YOU', album_id: 'igor', artist_id: 'tyler-the-creator', artist_name: 'Tyler, The Creator', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6f/e3/09/6fe30938-89fb-e4ae-d67a-648746c26db1/196871668248.jpg/1000x1000bb.jpg', duration: '6:15', duration_seconds: 375, key_line: "Thank you for the love, thank you for the joy.", lore_count: 19 },

    { id: 'supermodel', title: 'Supermodel', album_id: 'ctrl', artist_id: 'sza', artist_name: 'SZA', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a2/bc/ad/a2bcad46-b389-4be1-8bac-5a0959b0b8e4/886446548449.jpg/1000x1000bb.jpg', duration: '3:01', duration_seconds: 181, key_line: "I wish I was a supermodel, I wish I could be like you.", lore_count: 10 },
    { id: 'drew-barrymore', title: 'Drew Barrymore', album_id: 'ctrl', artist_id: 'sza', artist_name: 'SZA', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a2/bc/ad/a2bcad46-b389-4be1-8bac-5a0959b0b8e4/886446548449.jpg/1000x1000bb.jpg', duration: '3:51', duration_seconds: 231, key_line: "Is it warm enough for ya inside me?", lore_count: 14 },
    { id: 'love-galore', title: 'Love Galore', album_id: 'ctrl', artist_id: 'sza', artist_name: 'SZA', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a2/bc/ad/a2bcad46-b389-4be1-8bac-5a0959b0b8e4/886446548449.jpg/1000x1000bb.jpg', duration: '4:35', duration_seconds: 275, key_line: "Done with these n****s, I don't love 'em.", lore_count: 9 },
    { id: 'the-weekend', title: 'The Weekend', album_id: 'ctrl', artist_id: 'sza', artist_name: 'SZA', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a2/bc/ad/a2bcad46-b389-4be1-8bac-5a0959b0b8e4/886446548449.jpg/1000x1000bb.jpg', duration: '4:32', duration_seconds: 272, key_line: "My main n**** got a main n****.", lore_count: 16 },
    { id: '20-something', title: '20 Something', album_id: 'ctrl', artist_id: 'sza', artist_name: 'SZA', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a2/bc/ad/a2bcad46-b389-4be1-8bac-5a0959b0b8e4/886446548449.jpg/1000x1000bb.jpg', duration: '3:18', duration_seconds: 198, key_line: "Honest to God, I'm just a 20-something.", lore_count: 13 },

    { id: 'accordion', title: 'Accordion', album_id: 'madvillainy', artist_id: 'mf-doom', artist_name: 'MF DOOM', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/18/b4/9a/18b49ad5-6407-7169-27f4-d1c8bcb5504b/s05.nqwebndj.jpg/1000x1000bb.jpg', duration: '1:58', duration_seconds: 118, key_line: "Living off borrowed time the clock tick faster.", lore_count: 15 },
    { id: 'meat-grinder', title: 'Meat Grinder', album_id: 'madvillainy', artist_id: 'mf-doom', artist_name: 'MF DOOM', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/18/b4/9a/18b49ad5-6407-7169-27f4-d1c8bcb5504b/s05.nqwebndj.jpg/1000x1000bb.jpg', duration: '2:11', duration_seconds: 131, key_line: "Trippin' off the beat kinda, dripping off the meat grinder.", lore_count: 14 },
    { id: 'americas-most-blunted', title: "America's Most Blunted", album_id: 'madvillainy', artist_id: 'mf-doom', artist_name: 'MF DOOM', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/18/b4/9a/18b49ad5-6407-7169-27f4-d1c8bcb5504b/s05.nqwebndj.jpg/1000x1000bb.jpg', duration: '3:54', duration_seconds: 234, key_line: "Creativity, it's a proven fact, is boosted by the leaf.", lore_count: 8 },
    { id: 'all-caps', title: 'All Caps', album_id: 'madvillainy', artist_id: 'mf-doom', artist_name: 'MF DOOM', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/18/b4/9a/18b49ad5-6407-7169-27f4-d1c8bcb5504b/s05.nqwebndj.jpg/1000x1000bb.jpg', duration: '2:10', duration_seconds: 130, key_line: "Just remember ALL CAPS when you spell the man name.", lore_count: 26 },

    { id: 'garden-song', title: 'Garden Song', album_id: 'punisher', artist_id: 'phoebe-bridgers', artist_name: 'Phoebe Bridgers', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/5a/5d/1f/5a5d1fde-7f6f-9997-3bca-d75f1e799464/656605154565.jpg/1000x1000bb.jpg', duration: '3:39', duration_seconds: 219, key_line: "Someday, I'm gonna live in your house up on the hill.", lore_count: 12 },
    { id: 'kyoto', title: 'Kyoto', album_id: 'punisher', artist_id: 'phoebe-bridgers', artist_name: 'Phoebe Bridgers', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/5a/5d/1f/5a5d1fde-7f6f-9997-3bca-d75f1e799464/656605154565.jpg/1000x1000bb.jpg', duration: '3:04', duration_seconds: 184, key_line: "I'm gonna kill you if you don't beat me to it.", lore_count: 17 },
    { id: 'punisher-track', title: 'Punisher', album_id: 'punisher', artist_id: 'phoebe-bridgers', artist_name: 'Phoebe Bridgers', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/5a/5d/1f/5a5d1fde-7f6f-9997-3bca-d75f1e799464/656605154565.jpg/1000x1000bb.jpg', duration: '3:09', duration_seconds: 189, key_line: "I write a line about your house, and then I erase it.", lore_count: 9 },
    { id: 'i-know-the-end', title: 'I Know the End', album_id: 'punisher', artist_id: 'phoebe-bridgers', artist_name: 'Phoebe Bridgers', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/5a/5d/1f/5a5d1fde-7f6f-9997-3bca-d75f1e799464/656605154565.jpg/1000x1000bb.jpg', duration: '5:44', duration_seconds: 344, key_line: "The end is here... screaming into the void.", lore_count: 28 },

    { id: 'green-light', title: 'Green Light', album_id: 'melodrama', artist_id: 'lorde', artist_name: 'Lorde', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/58/11/b1/5811b172-e180-25a6-69e6-4385fbbfb5dc/17UM1IM02207.rgb.jpg/1000x1000bb.jpg', duration: '3:54', duration_seconds: 234, key_line: "I'm waiting for it, that green light, I want it.", lore_count: 13 },
    { id: 'liability', title: 'Liability', album_id: 'melodrama', artist_id: 'lorde', artist_name: 'Lorde', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/58/11/b1/5811b172-e180-25a6-69e6-4385fbbfb5dc/17UM1IM02207.rgb.jpg/1000x1000bb.jpg', duration: '2:52', duration_seconds: 172, key_line: "They're gonna watch me disappear into the sun.", lore_count: 19 },
    { id: 'supercut', title: 'Supercut', album_id: 'melodrama', artist_id: 'lorde', artist_name: 'Lorde', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/58/11/b1/5811b172-e180-25a6-69e6-4385fbbfb5dc/17UM1IM02207.rgb.jpg/1000x1000bb.jpg', duration: '4:37', duration_seconds: 277, key_line: "In my head, I do everything right.", lore_count: 16 },

    { id: 'archangel', title: 'Archangel', album_id: 'untrue', artist_id: 'burial', artist_name: 'Burial', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9d/0f/1c/9d0f1c2b-2fae-d8ac-3920-ce9ec5bc85b5/7982.jpg/1000x1000bb.jpg', duration: '3:58', duration_seconds: 238, key_line: "Holding you, loving you, holding you...", lore_count: 14 },
    { id: 'near-dark', title: 'Near Dark', album_id: 'untrue', artist_id: 'burial', artist_name: 'Burial', cover_art_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9d/0f/1c/9d0f1c2b-2fae-d8ac-3920-ce9ec5bc85b5/7982.jpg/1000x1000bb.jpg', duration: '3:54', duration_seconds: 234, key_line: "I can't take my eyes off you.", lore_count: 8 }
  ] as Track[],

  samples: [
    {
      id: 's-1',
      track_id: 'nikes',
      source_artist: 'Pharrell Williams / The Neptunes',
      source_track: 'Vocal Pitched Down Template',
      year: 2004,
      notes: 'Sub-bass warmth and pitch-down duality representing Frank\'s inner monologue.'
    },
    {
      id: 's-2',
      track_id: 'pink-plus-white',
      source_artist: 'Stevie Wonder',
      source_track: "Never Dreamed You'd Leave in Summer",
      year: 1970,
      notes: 'Piano chord inversions and acoustic strumming directly referencing Stevie Wonder.'
    },
    {
      id: 's-3',
      track_id: 'wesleys-theory',
      source_artist: 'Boris Gardiner',
      source_track: 'Every N***** Is a Star',
      year: 1973,
      notes: 'The iconic reggae string orchestration opening To Pimp A Butterfly.'
    },
    {
      id: 's-4',
      track_id: 'king-kunta',
      source_artist: 'James Brown / Mausberg',
      source_track: 'The Payback / Get Nekkid',
      year: 1973,
      notes: 'Unstoppable funk bassline combined with West Coast G-Funk vocal chops.'
    },
    {
      id: 's-5',
      track_id: 'accordion',
      source_artist: 'Daedelus',
      source_track: 'Experience',
      year: 2002,
      notes: 'The looping accordion sample Madlib chopped for MF DOOM on Madvillainy.'
    },
    {
      id: 's-6',
      track_id: 'meat-grinder',
      source_artist: 'The Hellers',
      source_track: 'Sleeping Dogs',
      year: 1968,
      notes: 'Eerie reversed guitar and bass wobble giving Meat Grinder its elastic texture.'
    }
  ] as Sample[],

  lore: [
    {
      id: 'doom-mask',
      title: 'The mask is not a costume',
      author: 'villain.scholar',
      author_handle: 'villain.scholar',
      depth: 'deep',
      excerpt: 'MF DOOM wore the mask because Daniel Dumile was killed, in a sense, when his brother died in 1993. The mask is a refusal of the music industry that ate him alive once already.',
      body: `MF DOOM wore the mask because Daniel Dumile was killed, in a sense, when his brother KMD Subroc died in 1993. When Elektra dropped KMD over controversial album art, Dumile went destitute, homeless in Manhattan, sleeping on benches.

When he re-emerged at the Nuyorican Poets Cafe in 1998 with a pantyhose over his face, it was not theatrical gimmickry. It was an explicit refusal of image culture. The mask asserts that the rhyme structure matters more than the face. In an era dominated by celebrity image, DOOM became an archetype.

Even at live shows, DOOM hired "DOOMpostors" — double body actors in metal masks — forcing audiences to question the boundary between the performer and the avatar. As DOOM famously stated: "You come to hear the show, not to look at the guy."`,
      album_id: 'madvillainy',
      track_id: 'all-caps',
      votes: 901,
      comments: 14,
      created_at: '2026-02-14T10:00:00Z'
    },
    {
      id: 'tpab-poem',
      title: 'The Poem, line by line',
      author: 'compton.cartographer',
      author_handle: 'compton.cartographer',
      depth: 'deep',
      excerpt: 'Kendrick recites a poem across the entire album, adding lines as the record progresses. By the end, he reads the whole thing to Tupac.',
      body: `Across To Pimp A Butterfly, Kendrick Lamar delivers a cumulative spoken-word poem. After "Wesley's Theory", we get two lines. After "King Kunta", four lines. After "u", the emotional breakdown.

By "Mortal Man", the complete 12-stanza poem is unveiled. It reveals the central allegory of the caterpillar and the butterfly:

"The caterpillar is a prisoner to the streets that conceived it. It only knows one survivor instinct: to consume everything around it for its own protection... Until one day, the caterpillar attempts to notice how much it has changed. It builds a cocoon around itself until it is hidden... And inside that cocoon, it discovers its wings."

The climax comes when Kendrick speaks directly to an archived interview tape of 2Pac Shakur from 1994, bridging two generations of West Coast rap leaders in an eternal dialogue about revolution and mortality.`,
      album_id: 'to-pimp-a-butterfly',
      track_id: 'mortal-man',
      votes: 689,
      comments: 22,
      created_at: '2026-03-01T12:00:00Z'
    },
    {
      id: 'blonde-blond-name',
      title: 'Why is the album called Blonde when the cover says Blond?',
      author: 'ivy.archivist',
      author_handle: 'ivy.archivist',
      depth: 'deep',
      excerpt: 'Frank shipped a record with two spellings. The masculine "Blond" on the cover, the feminine "Blonde" in the metadata. This is not a typo. It is the whole album in one decision.',
      body: `In French grammar, "Blond" is masculine and "Blonde" is feminine. Frank Ocean placed "BLOND" in bold sans-serif across the physical album cover, while streaming services received "Blonde" in digital metadata.

This duality mirrors the album's core themes:
1. Gender fluidity and bisexual identity
2. The dual perspective of 17-year-old youth vs 28-year-old recollection
3. The double release of the visual video project "Endless" alongside the traditional LP "Blonde"

By embedding gendered grammar directly into the title, Frank signaled that every story on the album contains two perspectives simultaneously.`,
      album_id: 'blonde',
      track_id: 'nights',
      votes: 412,
      comments: 9,
      created_at: '2026-01-20T08:30:00Z'
    },
    {
      id: 'ivy-cover-art',
      title: 'The car on the cover is a 1991 Acura NSX, photographed by Wolfgang Tillmans',
      author: 'frank.files',
      author_handle: 'frank.files',
      depth: 'community',
      excerpt: 'The iconic Blonde album cover photo shows Frank Ocean with green hair in a shower, taken by fine-art photographer Wolfgang Tillmans.',
      body: `The iconic cover image of Blonde was taken by German photographer Wolfgang Tillmans in his London studio. Frank sits in a tiled shower stall with bright green dyed hair, hand covering his face in exhaustion or relief.

Inside the accompanying 360-page "Boys Don't Cry" magazine, Frank included photos of his personal 1991 Acura NSX and BMW E30 M3 in Tokyo and Los Angeles. As Frank wrote in his essay: "Cars and music were the two things that gave me total autonomy when I was growing up."`,
      album_id: 'blonde',
      track_id: 'ivy',
      votes: 278,
      comments: 5,
      created_at: '2026-03-10T14:15:00Z'
    },
    {
      id: 'videotape-clicks',
      title: 'The clicks at the end are not glitches',
      author: 'rainbow.reader',
      author_handle: 'rainbow.reader',
      depth: 'deep',
      excerpt: "The percussion that fragments at the end of 'Videotape' is the song dying with the narrator. Listen on headphones in the dark.",
      body: `Music theorist Warren Lain popularized the breakdown of Radiohead's "Videotape" syncopation. What sounds like a straightforward piano chord progression on beat 1 is actually played on the off-beat, creating a hidden 16th-note syncopation.

When Phil Selway's drum machine enters at the conclusion, it disintegrates into erratic clicks. It is not an audio clipping glitch; it is an intentional metric modulation simulating the physical tape running off the reel at the moment of death.`,
      album_id: 'in-rainbows',
      track_id: 'videotape',
      votes: 234,
      comments: 8,
      created_at: '2026-02-28T16:40:00Z'
    }
  ] as LoreEntry[],

  theories: [
    {
      id: 'kendrick-is-the-caterpillar',
      title: 'Kendrick is the caterpillar, not the butterfly',
      author: 'compton.cartographer',
      author_handle: 'compton.cartographer',
      stance: 'close reading',
      abstract: "The album title implies the butterfly is the goal. But every line in 'Mortal Man' suggests Kendrick believes he's still the caterpillar — and that the butterfly was Tupac, the one who got out of the cocoon first and was killed for it.",
      citations: ['Mortal Man (12:07)', 'u (02:14)', 'To Pimp A Butterfly Liner Notes'],
      supporters: 218,
      challengers: 71,
      replies: 15,
      album_id: 'to-pimp-a-butterfly',
      track_id: 'mortal-man',
      created_at: '2026-02-18T11:20:00Z'
    },
    {
      id: 'blonde-is-about-time',
      title: 'Blonde is an album about time, not love',
      author: 'ivy.archivist',
      author_handle: 'ivy.archivist',
      stance: 'deep read',
      abstract: "Everyone reads Blonde as a breakup album. It isn't. Every song is about the same person at different ages. The romantic loss is the cover story for the real one: who you were at 17 is dead, and you're the one who killed him.",
      citations: ['Nights (03:28 beat switch)', 'White Ferrari (02:40)', 'Futura Free (04:10)'],
      supporters: 142,
      challengers: 38,
      replies: 11,
      album_id: 'blonde',
      track_id: 'nights',
      created_at: '2026-01-25T15:00:00Z'
    },
    {
      id: 'in-rainbows-marriage-record',
      title: 'In Rainbows is the only Radiohead record about staying',
      author: 'rainbow.reader',
      author_handle: 'rainbow.reader',
      stance: 'perspective',
      abstract: "Every other Radiohead album is about leaving — society, the planet, the self. In Rainbows is about staying in a long, complicated love. The warmth of the record is the warmth of a room you've decided not to leave.",
      citations: ['House of Cards', 'Jigsaw Falling Into Place', 'Weird Fishes'],
      supporters: 89,
      challengers: 12,
      replies: 6,
      album_id: 'in-rainbows',
      track_id: 'weird-fishes',
      created_at: '2026-03-02T09:10:00Z'
    }
  ] as Theory[],

  felt_states: [
    {
      id: 'dissociative-summer',
      name: 'dissociative summer',
      felt_state: 'summer that loops in your head years later',
      description: 'Golden hour heat where time stretches unnaturally. You are watching yourself live through moments you know will become memories before they even end.',
      color: '#FFD479',
      associated_track_ids: ['pink-plus-white', 'ivy', 'drew-barrymore', 'kyoto'],
      associated_album_ids: ['blonde', 'ctrl', 'punisher'],
      key_lyrics: ['"If you could log it in your mind..."', '"I thought that I was dreaming when you said you loved me"']
    },
    {
      id: 'longing-loop',
      name: 'longing loop',
      felt_state: 'rereading the text. it has not changed.',
      description: 'The physical ache of wanting a reply or resolution that is never coming. Compulsive checking, looping melodies, and internal monologues that re-fight old arguments.',
      color: '#FF1493',
      associated_track_ids: ['nights', 'earfquake', 'u', 'liability'],
      associated_album_ids: ['blonde', 'igor', 'melodrama'],
      key_lyrics: ['"Every night fucks up the day..."', '"Don\'t leave, it\'s my fault"']
    },
    {
      id: 'twilight-driving',
      name: 'twilight driving',
      felt_state: 'highway as therapy',
      description: 'Cruising down a quiet highway at sunset or dusk. The car cabin is a private isolation chamber where songs hit at maximum weight.',
      color: '#6E5BFF',
      associated_track_ids: ['white-ferrari', 'supercut', 'weird-fishes', 'archangel'],
      associated_album_ids: ['blonde', 'melodrama', 'in-rainbows', 'untrue'],
      key_lyrics: ['"I\'m sure we\'re taller in another dimension"', '"In my head, I do everything right"']
    },
    {
      id: 'third-shift',
      name: 'third shift',
      felt_state: '3:17am. the kitchen light is too bright.',
      description: 'Late night insomnia or early morning quiet when the rest of the world is asleep. Unvarnished honesty, quiet paranoia, and deep contemplation.',
      color: '#0F2E3F',
      associated_track_ids: ['seigfried', 'videotape', '20-something', 'near-dark'],
      associated_album_ids: ['blonde', 'in-rainbows', 'ctrl', 'untrue'],
      key_lyrics: ['"I\'d rather live in jail than live in a suburban home"', '"Honest to God, I\'m just a 20-something"']
    },
    {
      id: 'protest-hymn',
      name: 'protest hymn',
      felt_state: 'you are in a crowd and you are not alone',
      description: 'Collective catharsis in times of struggle. Voices raised together in defiance, resilience, and unity.',
      color: '#CCFF00',
      associated_track_ids: ['alright', 'king-kunta', 'i-know-the-end'],
      associated_album_ids: ['to-pimp-a-butterfly', 'punisher'],
      key_lyrics: ['"N****, we gon\' be alright!"', '"Screaming into the void"']
    },
    {
      id: 'mirror-confrontation',
      name: 'mirror confrontation',
      felt_state: 'talking to yourself in second person',
      description: 'The terrifying moment of raw self-assessment. Stripping away excuses and facing your own flaws without sugarcoating.',
      color: '#8B0000',
      associated_track_ids: ['u', 'liability', 'supermodel'],
      associated_album_ids: ['to-pimp-a-butterfly', 'melodrama', 'ctrl'],
      key_lyrics: ['"Loving you is complicated, I place the blame on you"', '"They\'re gonna watch me disappear into the sun"']
    },
    {
      id: 'pink-heartbreak',
      name: 'pink heartbreak',
      felt_state: 'crying with the windows down',
      description: 'Saccharine pop gloss wrapping around devasting romantic loss. High-tempo dance beats carrying tragic confessions.',
      color: '#FF8FB1',
      associated_track_ids: ['green-light', 'gone-gone-thank-you', 'love-galore'],
      associated_album_ids: ['melodrama', 'igor', 'ctrl'],
      key_lyrics: ['"I\'m waiting for it, that green light"', '"Thank you for the love"']
    },
    {
      id: 'situationship-blues',
      name: 'situationship blues',
      felt_state: 'you said "just talking". it\'s been seven months.',
      description: 'Undefined intimacy, blurry boundaries, and the quiet desperation of wanting commitment while pretending to be cool with casualness.',
      color: '#7A6E5A',
      associated_track_ids: ['the-weekend', 'new-magic-wand', 'ivy'],
      associated_album_ids: ['ctrl', 'igor', 'blonde'],
      key_lyrics: ['"My main n**** got a main n****"', '"Please don\'t leave me"']
    }
  ] as FeltState[],

  connectionsNodes: [
    { id: 'madlib', label: 'Madlib', album_id: 'madvillainy', artist_id: 'madlib', type: 'producer' },
    { id: 'mf-doom', label: 'MF DOOM', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'artist' },
    { id: 'madvillain', label: 'Madvillain', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'artist' },
    { id: 'madvillainy-2004', label: 'madvillainy (2004)', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'release' },
    { id: 'ivy', label: 'IVY', album_id: 'blonde', artist_id: 'frank-ocean', type: 'track' },
    { id: 'alright', label: 'alRIGHT', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', type: 'track' },
    { id: 'sample-lines', label: 'SAMPLE-LINES', album_id: 'madvillainy', artist_id: 'madlib', type: 'sample' },
    { id: 'production-lineage', label: 'PRODUCTION-LINEAGE', album_id: 'madvillainy', artist_id: 'madlib', type: 'producer' },
    { id: 'scene-overlap', label: 'SCENE-OVERLAP', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'vibe' },
    { id: 'tracks', label: 'TRACKS', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'track' },
    { id: 'crators', label: 'CRATORS', album_id: 'madvillainy', artist_id: 'madlib', type: 'artist' },
    { id: 'nights', label: 'Nights', album_id: 'blonde', artist_id: 'frank-ocean', type: 'track' },
    { id: 'u', label: 'u', album_id: 'to-pimp-a-butterfly', artist_id: 'kendrick-lamar', type: 'track' },
    { id: 'weird-fishes', label: 'Weird Fishes', album_id: 'in-rainbows', artist_id: 'radiohead', type: 'track' },
    { id: 'earfquake', label: 'EARFKAKE', album_id: 'igor', artist_id: 'tyler-the-creator', type: 'track' },
    { id: 'the-weekend', label: 'The Weekend', album_id: 'ctrl', artist_id: 'sza', type: 'track' },
    { id: 'accordion', label: 'Accordion', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'track' },
    { id: 'kyoto', label: 'Kyoto', album_id: 'punisher', artist_id: 'phoebe-bridgers', type: 'track' },
    { id: 'green-light', label: 'Green Light', album_id: 'melodrama', artist_id: 'lorde', type: 'track' },
    { id: 'archangel', label: 'Archangel', album_id: 'untrue', artist_id: 'burial', type: 'track' },
    { id: 'spoke-1', label: 'tape-loop-a', album_id: 'madvillainy', artist_id: 'madlib', type: 'sample' },
    { id: 'spoke-2', label: 'crate-vinyl-92', album_id: 'madvillainy', artist_id: 'madlib', type: 'sample' },
    { id: 'spoke-3', label: 'synth-chop-x', album_id: 'blonde', artist_id: 'frank-ocean', type: 'sample' },
    { id: 'spoke-4', label: 'vocal-pitch-01', album_id: 'madvillainy', artist_id: 'mf-doom', type: 'sample' }
  ] as ConnectionNode[],

  connectionsEdges: [
    {
      id: 'e-mv-1',
      source: 'madlib',
      target: 'madvillain',
      type: 'production-lineage',
      label: 'production shift',
      description: 'Collaborative duality between Madlib beats and MF DOOM rhymes.',
      weight: 1.0
    },
    {
      id: 'e-mv-2',
      source: 'mf-doom',
      target: 'madvillain',
      type: 'production-lineage',
      label: 'direct reference',
      description: 'Canonical alter-ego synthesis on Madvillainy.',
      weight: 1.0
    },
    {
      id: 'e-mv-3',
      source: 'madlib',
      target: 'mf-doom',
      type: 'production-lineage',
      label: 'sample chop',
      description: 'Raw SP-303 sampler chops custom built for DOOM.',
      weight: 1.0
    },
    {
      id: 'e-mv-4',
      source: 'madlib',
      target: 'ivy',
      type: 'production-lineage',
      label: 'direct chop',
      description: 'Lo-fi guitar loop processing influencing Frank Ocean’s pitch aesthetic.',
      weight: 0.85
    },
    {
      id: 'e-mv-5',
      source: 'madvillain',
      target: 'madvillainy-2004',
      type: 'album-sibling',
      label: 'release 2004',
      description: 'Landmark underground hip-hop LP release date.',
      weight: 0.9
    },
    {
      id: 'e-mv-6',
      source: 'madvillain',
      target: 'sample-lines',
      type: 'production-lineage',
      label: 'sample chop',
      description: 'Brazilian jazz and obscure comic book audio samples.',
      weight: 0.95
    },
    {
      id: 'e-mv-7',
      source: 'mf-doom',
      target: 'production-lineage',
      label: 'direct chop',
      description: 'Monologue cuts and vintage cartoon villain voice clips.',
      weight: 0.8
    },
    {
      id: 'e-mv-8',
      source: 'mf-doom',
      target: 'scene-overlap',
      type: 'scene-overlap',
      label: 'scene overlap',
      description: 'Stones Throw underground LA-NYC rap crossover era.',
      weight: 0.85
    },
    {
      id: 'e-mv-9',
      source: 'production-lineage',
      target: 'tracks',
      type: 'production-lineage',
      label: 'direct reference',
      description: 'Accordion, Meat Grinder, and All Caps arrangement DNA.',
      weight: 0.75
    },
    {
      id: 'e-mv-10',
      source: 'madlib',
      target: 'alright',
      type: 'scene-overlap',
      label: 'alRIGHT',
      description: 'West Coast jazz rap lineage connecting Madlib to Kendrick Lamar.',
      weight: 0.8
    },
    {
      id: 'e-1',
      source: 'nights',
      target: 'ivy',
      type: 'album-sibling',
      label: 'album sibling',
      description: 'Track lives in same record (Blonde)',
      weight: 1.0
    },
    {
      id: 'e-2',
      source: 'nights',
      target: 'u',
      type: 'mood-cousin',
      label: 'mood cousin',
      description: 'Shares two-part vocal pitch shift structure reflecting emotional crisis.',
      weight: 0.8
    },
    {
      id: 'e-3',
      source: 'weird-fishes',
      target: 'nights',
      type: 'production-lineage',
      label: 'production lineage',
      description: 'Ambient guitar layering and tempo momentum driving disassociative focus.',
      weight: 0.75
    },
    {
      id: 'e-4',
      source: 'accordion',
      target: 'archangel',
      type: 'production-lineage',
      label: 'sample chop',
      description: 'Choppy off-grid sample slicing that transforms acoustic instruments into ghosts.',
      weight: 0.85
    },
    {
      id: 'e-spk-1',
      source: 'ivy',
      target: 'spoke-3',
      type: 'production-lineage',
      label: 'tape loop',
      description: 'Guitar loop pitch variance.',
      weight: 0.6
    },
    {
      id: 'e-spk-2',
      source: 'madlib',
      target: 'spoke-1',
      type: 'production-lineage',
      label: 'vinyl chop',
      description: 'Rare 1970s record crate sample.',
      weight: 0.6
    }
  ] as ConnectionEdge[],

  transitions: [
    {
      id: 't-1',
      album_id: 'blonde',
      from_track: 'Nikes',
      to_track: 'Ivy',
      type: 'Tone Switch',
      notes: 'Transition from high-pitched futuristic synth introspection into dry organic guitar strumming.'
    },
    {
      id: 't-2',
      album_id: 'blonde',
      from_track: 'Nights (Part 1)',
      to_track: 'Nights (Part 2)',
      type: 'Midpoint Pitch Shift',
      notes: 'The 3:28 mark beat switch. Frank pitch-shifts his voice down into a pitched-slow reflection, symbolizing the transition from day to night.'
    },
    {
      id: 't-3',
      album_id: 'to-pimp-a-butterfly',
      from_track: 'u',
      to_track: 'Alright',
      type: 'Resparated Soul',
      notes: 'The hotel room breakdown in "u" gives way to Pharrell Williams\' celebratory brass riff on "Alright".'
    }
  ] as Transition[],

  curators: [
    {
      id: 'compton-cartographer',
      name: 'Jordan Vance',
      handle: 'compton.cartographer',
      bio: "mapping kendrick's nested narratives one bar at a time",
      depth_score: 94,
      scenes: ['conscious-hip-hop', 'west-coast'],
      lore_count: 14,
      theory_count: 8,
      joined: '2025-01-10',
      patron_album_id: 'to-pimp-a-butterfly'
    },
    {
      id: 'villain-scholar',
      name: 'Darius King',
      handle: 'villain.scholar',
      bio: 'ALL CAPS WHEN YOU SPELL THE MAN NAME',
      depth_score: 91,
      scenes: ['underground-hip-hop', 'boom-bap'],
      lore_count: 19,
      theory_count: 5,
      joined: '2024-11-12',
      patron_album_id: 'madvillainy'
    },
    {
      id: 'ivy-archivist',
      name: 'Isla Chen',
      handle: 'ivy.archivist',
      bio: "blonde / channel orange / boys don't cry zine archive",
      depth_score: 89,
      scenes: ['alt-r&b', 'indie-pop'],
      lore_count: 22,
      theory_count: 9,
      joined: '2025-03-01',
      patron_album_id: 'blonde'
    },
    {
      id: 'rainbow-reader',
      name: 'Kaelen Miller',
      handle: 'rainbow.reader',
      bio: 'every radiohead record, twice, with notes',
      depth_score: 76,
      scenes: ['art-rock', 'electronic'],
      lore_count: 11,
      theory_count: 4,
      joined: '2025-02-14',
      patron_album_id: 'in-rainbows'
    }
  ] as Curator[],

  comments: [
    {
      id: 'c-1',
      target_type: 'lore',
      target_id: 'doom-mask',
      author_handle: 'ivy.archivist',
      author_display_name: 'Isla Chen',
      body: 'The DOOMpostor story at the Toronto show in 2010 still blows my mind. The audience realized it wasn\'t him only after the third song!',
      created_at: '2026-02-15T09:30:00Z'
    },
    {
      id: 'c-2',
      target_type: 'lore',
      target_id: 'tpab-poem',
      author_handle: 'villain.scholar',
      author_display_name: 'Darius King',
      body: 'The way the poem grows line by line is unmatched. You don\'t even realize he\'s building a full poem until track 6.',
      created_at: '2026-03-02T14:20:00Z'
    },
    {
      id: 'c-3',
      target_type: 'theory',
      target_id: 'blonde-is-about-time',
      author_handle: 'compton.cartographer',
      author_display_name: 'Jordan Vance',
      body: 'Totally co-sign this. The audio clip of his brother at the end of Futura Free seals the deal. It\'s about innocence lost.',
      created_at: '2026-01-26T18:05:00Z'
    }
  ] as Comment[],

  users: [
    {
      id: 'usr-admin-yash',
      email: 'yash@unmapped',
      handle: 'yash.director',
      password: 'admin',
      role: 'admin',
      display_name: 'Yash (Archive Director)',
      bio: 'Chief Architect and Director of the Unmapped Culture Graph.',
      avatar_url: 'https://cdn-images.dzcdn.net/images/artist/882155c08dc31d6464d6d580083c968c/1000x1000-000000-80-0-0.jpg',
      favorite_genres: ['alt-r&b', 'art-rock', 'ambient-electronic', 'hip-hop'],
      favorite_artist_ids: ['frank-ocean', 'kendrick-lamar', 'radiohead', 'burial'],
      saved_album_ids: ['blonde', 'to-pimp-a-butterfly', 'in-rainbows', 'untrue'],
      saved_track_ids: ['nights', 'mortal-man', 'reckoner', 'archangel'],
      patron_album_id: 'blonde',
      created_at: '2025-01-01T00:00:00Z',
      spotify_connected: true,
      spotify_username: 'yash_unmapped'
    },
    {
      id: 'usr-admin',
      email: 'admin@unmapped.fm',
      handle: 'unmapped-admin',
      password: 'admin',
      role: 'admin',
      display_name: 'Archive Director',
      bio: 'Keeper of the Unmapped music culture graph.',
      avatar_url: '',
      favorite_genres: ['alt-r&b', 'art-rock', 'experimental'],
      favorite_artist_ids: ['frank-ocean', 'radiohead', 'kendrick-lamar'],
      saved_album_ids: ['blonde', 'in-rainbows'],
      saved_track_ids: ['nights', 'weird-fishes'],
      patron_album_id: 'blonde',
      created_at: '2025-01-01T00:00:00Z'
    },
    {
      id: 'usr-curator-1',
      email: 'jordan@unmapped.fm',
      handle: 'compton.cartographer',
      role: 'curator',
      display_name: 'Jordan Vance',
      bio: "mapping kendrick's nested narratives one bar at a time",
      favorite_genres: ['conscious-hip-hop', 'west-coast'],
      favorite_artist_ids: ['kendrick-lamar'],
      saved_album_ids: ['to-pimp-a-butterfly'],
      saved_track_ids: ['mortal-man', 'alright'],
      patron_album_id: 'to-pimp-a-butterfly',
      created_at: '2025-01-10T00:00:00Z'
    }
  ] as User[],

  collections: [
    {
      id: 'col-1',
      user_id: 'usr-admin-yash',
      title: 'songs to drive at 3am under sodium lights',
      note: 'Hypnotic, slow-tempo, pitch-shifted isolation soundscapes.',
      item_ids: ['nights', 'white-ferrari', 'archangel', 'near-dark'],
      created_at: '2026-02-01T00:00:00Z',
      spotify_playlist_url: 'https://open.spotify.com/playlist/37i9dQZF1DX4WY4goI233W'
    }
  ] as Collection[],

  news: [] as any[],

  citations: [
    {
      id: 'cit-1',
      title: 'MF DOOM Village Voice 2004 Interview',
      source_type: 'interview',
      author_or_publisher: 'Sasha Frere-Jones / Village Voice',
      url_or_media: 'https://villagevoice.com/mf-doom-interview-2004',
      timestamp: 'p. 28',
      excerpt_quote: '"The mask is an explicit refusal of image culture. You come to hear the show, not to look at the guy."',
      verified: true,
      verified_by: 'admin_yash',
      created_at: '2026-01-10T12:00:00Z',
      entity_type: 'artist',
      entity_id: 'mf-doom'
    },
    {
      id: 'cit-2',
      title: 'Madlib Red Bull Music Academy Lecture',
      source_type: 'youtube_timestamp',
      author_or_publisher: 'Red Bull Music Academy',
      url_or_media: 'https://youtube.com/watch?v=sample-madlib-rbma',
      timestamp: '14:22',
      excerpt_quote: '"I chopped the Daedelus accordion sample in a hotel room in Mumbai on an SP-303 with no headphones."',
      verified: true,
      verified_by: 'admin_yash',
      created_at: '2026-01-15T15:30:00Z',
      entity_type: 'edge',
      entity_id: 'e-5'
    },
    {
      id: 'cit-3',
      title: 'Wolfgang Tillmans Boys Don’t Cry Magazine Interview',
      source_type: 'magazine',
      author_or_publisher: 'Boys Don’t Cry Issue 1 / Wolfgang Tillmans',
      url_or_media: 'https://boysdontcry.co/archive/tillmans-interview',
      timestamp: 'Page 112',
      excerpt_quote: '"Frank sat in my studio shower stall with bright green hair after two days without sleeping."',
      verified: true,
      verified_by: 'admin_yash',
      created_at: '2026-02-01T10:00:00Z',
      entity_type: 'album',
      entity_id: 'blonde'
    },
    {
      id: 'cit-4',
      title: 'The Wire Magazine - Burial Untrue Feature',
      source_type: 'magazine',
      author_or_publisher: 'Mark Fisher / The Wire Issue 286',
      url_or_media: 'https://thewire.co.uk/issues/286/burial-untrue',
      timestamp: 'p. 34-36',
      excerpt_quote: '"Untrue is hauntology in reverse: a record about the ghosts of rave culture wandering night buses in South London."',
      verified: true,
      verified_by: 'admin_yash',
      created_at: '2026-02-12T09:00:00Z',
      entity_type: 'artist',
      entity_id: 'burial'
    },
    {
      id: 'cit-5',
      title: 'To Pimp A Butterfly Liner Notes & Audio Archive',
      source_type: 'liner_notes',
      author_or_publisher: 'Top Dawg Entertainment / Aftermath / Interscope',
      url_or_media: 'https://topdawg.com/tpab-liner-notes',
      timestamp: 'Mortal Man (12:07)',
      excerpt_quote: '"Audio snippet extracted from Tupac Shakur 1994 Swedish radio interview with permission."',
      verified: true,
      verified_by: 'admin_yash',
      created_at: '2026-03-01T14:00:00Z',
      entity_type: 'track',
      entity_id: 'mortal-man'
    }
  ] as any[],

  pendingReviews: [
    {
      id: 'pr-1',
      title: 'Sample Lineage: Accordion -> Daedelus Experience',
      type: 'connection_proposal',
      source: 'editorial_ai',
      author_handle: 'editorial.archivist',
      payload: {
        source: 'accordion',
        target: 'daedelus-experience',
        type: 'production-lineage',
        description: 'Chop of Daedelus 2002 accordion loop.',
        confidence: 98
      },
      status: 'pending',
      created_at: '2026-07-28T10:00:00Z',
      confidence_score: 98,
      reason: 'Matches acoustic spectrogram and RBMA interview citation.'
    },
    {
      id: 'pr-2',
      title: 'Community Lore: Frank Ocean & Boys Don’t Cry Pop-Ups',
      type: 'lore_submission',
      source: 'community',
      author_handle: 'ivy.archivist',
      payload: {
        title: 'The 4-City Pop-Up Newsstand Secret',
        body: 'On August 20, 2016, pop-up newsstands appeared simultaneously in LA, NYC, London, and Chicago distributing free copies of the magazine.'
      },
      status: 'pending',
      created_at: '2026-07-29T11:30:00Z',
      confidence_score: 92,
      reason: 'User attached 3 photos of newsstand receipts.'
    }
  ] as any[],

  contentReports: [
    {
      id: 'rep-1',
      target_type: 'lore',
      target_id: 'ivy-cover-art',
      reported_by: 'listener.joe',
      reason: 'Inaccurate vehicle year listed in draft headline',
      details: 'Claims 1991 Acura NSX but interior photo shows 1992 Japanese spec dashboard.',
      status: 'pending',
      soft_deleted: false,
      created_at: '2026-07-29T16:00:00Z'
    }
  ] as any[],

  sessions: {} as Record<string, string>
};

export function saveDb() {
  // In-memory state updated; persistent cloud storage is handled via Firebase Firestore
  clearDbIndexes();
}

export function loadDb() {
  // In-memory state initialized; initial cloud hydration occurs via syncFromFirestore()
  clearDbIndexes();
}

// --- OPTIMIZED INDEXES FOR HIGH-SCALE QUERYING ---
const artistIndex = new Map<string, Artist>();
const albumIndex = new Map<string, Album>();
const trackIndex = new Map<string, Track>();
const albumsByArtistIndex = new Map<string, Album[]>();
const tracksByArtistIndex = new Map<string, Track[]>();
const tracksByAlbumIndex = new Map<string, Track[]>();

export function clearDbIndexes(): void {
  artistIndex.clear();
  albumIndex.clear();
  trackIndex.clear();
  albumsByArtistIndex.clear();
  tracksByArtistIndex.clear();
  tracksByAlbumIndex.clear();
}

export function getArtistById(id: string): Artist | undefined {
  if (!id) return undefined;
  const key = id.toLowerCase();
  if (artistIndex.size === 0 && db.artists.length > 0) rebuildArtistIndexes();
  return artistIndex.get(key) || db.artists.find((a) => a.id.toLowerCase() === key || a.name.toLowerCase() === key);
}

export function getAlbumById(id: string): Album | undefined {
  if (!id) return undefined;
  const key = id.toLowerCase();
  if (albumIndex.size === 0 && db.albums.length > 0) rebuildAlbumIndexes();
  return albumIndex.get(key) || db.albums.find((a) => a.id.toLowerCase() === key || a.title.toLowerCase() === key);
}

export function getTrackById(id: string): Track | undefined {
  if (!id) return undefined;
  const key = id.toLowerCase();
  if (trackIndex.size === 0 && db.tracks.length > 0) rebuildTrackIndexes();
  return trackIndex.get(key) || db.tracks.find((t) => t.id.toLowerCase() === key || t.title.toLowerCase() === key);
}

export function getAlbumsByArtistId(artistId: string): Album[] {
  if (!artistId) return [];
  const key = artistId.toLowerCase();
  if (albumsByArtistIndex.size === 0 && db.albums.length > 0) rebuildAlbumIndexes();
  return albumsByArtistIndex.get(key) || db.albums.filter((al) => al.artist_id?.toLowerCase() === key || al.artist_name?.toLowerCase() === key);
}

export function getTracksByArtistId(artistId: string): Track[] {
  if (!artistId) return [];
  const key = artistId.toLowerCase();
  if (tracksByArtistIndex.size === 0 && db.tracks.length > 0) rebuildTrackIndexes();
  return tracksByArtistIndex.get(key) || db.tracks.filter((t) => t.artist_id?.toLowerCase() === key || t.artist_name?.toLowerCase() === key);
}

export function getTracksByAlbumId(albumId: string): Track[] {
  if (!albumId) return [];
  const key = albumId.toLowerCase();
  if (tracksByAlbumIndex.size === 0 && db.tracks.length > 0) rebuildTrackIndexes();
  return tracksByAlbumIndex.get(key) || db.tracks.filter((t) => t.album_id?.toLowerCase() === key);
}

function rebuildArtistIndexes(): void {
  artistIndex.clear();
  for (const art of db.artists) {
    if (art.id) artistIndex.set(art.id.toLowerCase(), art);
    if (art.name) artistIndex.set(art.name.toLowerCase(), art);
  }
}

function rebuildAlbumIndexes(): void {
  albumIndex.clear();
  albumsByArtistIndex.clear();
  for (const alb of db.albums) {
    if (alb.id) albumIndex.set(alb.id.toLowerCase(), alb);
    if (alb.title) albumIndex.set(alb.title.toLowerCase(), alb);
    
    if (alb.artist_id) {
      const aKey = alb.artist_id.toLowerCase();
      const list = albumsByArtistIndex.get(aKey) || [];
      list.push(alb);
      albumsByArtistIndex.set(aKey, list);
    }
    if (alb.artist_name) {
      const nameKey = alb.artist_name.toLowerCase();
      if (!albumsByArtistIndex.has(nameKey)) {
        albumsByArtistIndex.set(nameKey, albumsByArtistIndex.get(alb.artist_id?.toLowerCase() || '') || []);
      }
    }
  }
}

function rebuildTrackIndexes(): void {
  trackIndex.clear();
  tracksByArtistIndex.clear();
  tracksByAlbumIndex.clear();
  for (const trk of db.tracks) {
    if (trk.id) trackIndex.set(trk.id.toLowerCase(), trk);
    if (trk.title) trackIndex.set(trk.title.toLowerCase(), trk);

    if (trk.artist_id) {
      const aKey = trk.artist_id.toLowerCase();
      const list = tracksByArtistIndex.get(aKey) || [];
      list.push(trk);
      tracksByArtistIndex.set(aKey, list);
    }

    if (trk.album_id) {
      const albKey = trk.album_id.toLowerCase();
      const list = tracksByAlbumIndex.get(albKey) || [];
      list.push(trk);
      tracksByAlbumIndex.set(albKey, list);
    }
  }
}




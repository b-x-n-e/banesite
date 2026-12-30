/* ==========================================================================
   bxne — site content.
   Everything a visitor reads lives here. Edit freely; the page rebuilds from it.
   ========================================================================== */

window.SITE = {
  handle: 'bxne',
  name: 'BXNE',
  /* The one plain line on the home screen, under the wordmark: who you are and what you do. */
  tagline: 'I build tools and overlays for live streams.',

  /* The dial around the eye. Order = order on the dial. */
  menu: [
    { id: 'profile',  label: 'PROFILE',  hint: 'About me' },
    { id: 'works',    label: 'WORKS',    hint: 'What I have built' },
    { id: 'services', label: 'SERVICES', hint: 'Work with me' },
    { id: 'contact',  label: 'CONTACT',  hint: 'Get in touch' },
    { id: 'system',   label: 'SYSTEM',   hint: 'Site settings' },
  ],

  profile: {
    /* The opening line. A [phrase](work id) links to that work, and on desktop a still of it
       follows the pointer while it is over the phrase. */
    intro: 'I make tools for live streams: [chat overlays](banechat), [name cosmetics](nameflare), [socials panels](banesocials) and [ingest servers](toolkit).',
    bio: 'Most of it is plain JavaScript with no build step, one Node process and a SQLite file.',
    /* How I build: [habit, what it means] */
    ways: [
      ['No build step', 'Plain JavaScript that runs as written, in the browser and in OBS, with nothing to compile first.'],
      ['One process, one file', 'A Node server and a SQLite database. The whole back end is one process and one file.'],
    ],
    /* What I work with, grouped by where it runs: [group, [[name, what I use it for], ...]] */
    stack: [
      ['On stream', [['OBS and streaming', 'RTMP, SRT, WebRTC and browser sources.'], ['JavaScript', 'Overlays, studios and sites. Vanilla, no build step.']]],
      ['Behind the stream', [['Node.js', 'Servers, relays and chat ingestion.'], ['SQLite', 'Storage. Small, durable, one file.'], ['Cloudflare Workers', 'Edge APIs, tunnels and DNS.']]],
      ['On the desktop', [['Rust', 'Native desktop apps.']]],
    ],
  },

  /* Each work can show its own footage in the detail pane with `media`:
       media: { video: 'img/works/nameflare.mp4', image: 'img/works/nameflare.webp', alt: 'What the clip shows', ratio: '16 / 10' }
     `video` is a short, muted, looping screen recording of the real tool (MP4,
     H.264, 8-15s, no audio, under ~3 MB); `image` is its poster frame, or a
     still on its own. Real recordings only. Leave `media` out to show none. */
  /* `toy`: the note under a work's small playable version (js/toys.js, by id).
     `relic`: what the work's forged object is, in words, for people who cannot see it. The art
     itself is img/relics/<id>*, rendered by tools/blood-blender/relics.py. */
  works: [
    {
      id: 'nameflare',
      relic: 'A steel crown whose points are flames, over a pool of blood',
      toy: 'This one is a sketch in four styles. The studio stacks six layers and exports what you make.',
      name: 'Nameflare',
      kind: 'Name cosmetics',
      status: 'LIVE',
      tagline: 'Animated name cosmetics for stream chat.',
      body: 'Design a Flare (a gradient, image, glow or 3D style for your name), wear it with your Twitch, Kick or YouTube name, and share it with your community. Free to make, free to wear, open source.',
      points: [
        'Studio with up to six layers, glow, outlines, shadow stacks, 3D depth and motion',
        'Moderator review for every public Flare',
        'Public JSON API, change feed and a drop-in browser SDK',
        'One Node process with SQLite, mirrored on a Cloudflare Worker',
      ],
      tech: ['JavaScript', 'Node', 'SQLite', 'Workers'],
      media: { video: 'img/works/nameflare.mp4', image: 'img/works/nameflare.webp', alt: 'The Nameflare studio previewing a glowing gradient name, magnified and at chat size' },
      links: [
        ['Visit', 'https://nameflare.bxne.dev'],
        ['Source', 'https://github.com/b-x-n-e/nameflare'],
      ],
    },
    {
      id: 'banechat',
      relic: 'A set of steel wind-up teeth with red gums, standing in a red room',
      toy: 'This one is a sketch with four entrances. The real one has 19, 15 layouts, and your actual chat.',
      name: 'Banechat',
      kind: 'Chat overlay',
      status: 'LIVE',
      tagline: 'One chat overlay for Twitch, Kick and YouTube.',
      body: 'A real-time multi-platform chat overlay for OBS. It merges Twitch, Kick and YouTube Live into one feed, with a studio to style it and a test lab to rehearse it.',
      points: [
        '15 chat layouts and 15 pinned-message styles',
        'Motion engine: 19 physics-based entrances, or build your own',
        '7TV, BTTV and FFZ emotes, plus Nameflare Flares',
        'Chat rules, timed messages, and a relay for any custom source',
      ],
      tech: ['JavaScript', 'Node', 'WebSockets', 'OBS'],
      media: { video: 'img/works/banechat.mp4', image: 'img/works/banechat.webp', alt: "Banechat's live preview running a simulated chat from Twitch, Kick and YouTube" },
      links: [
        ['Visit', 'https://chat.bxne.dev'],
        ['Source', 'https://github.com/B-X-N-E/banechat'],
      ],
    },
    {
      id: 'toolkit',
      relic: 'An iron-strapped heart with pipes running in and out of it',
      toy: 'This one is a sketch of the idea: plug in what you stream with, and it comes out where you need it.',
      name: 'Bane Toolkit',
      kind: 'Stream control room',
      status: 'WIP',
      tagline: 'A self-hosted streaming control room.',
      body: 'Built on MediaMTX: ingest server, key-protected watch portal, tunnel-based public access, OBS scene automation and recordings, in one desktop app.',
      points: [
        'RTMP, SRT, RTSP, HLS and WebRTC ingests with generated keys',
        'Public access via Cloudflare Tunnel or Tailscale Funnel, no port forwarding',
        'Live HLS previews of every ingest',
      ],
      tech: ['Rust', 'Tauri v2', 'MediaMTX'],
      links: [],
    },
    {
      id: 'banesocials',
      relic: 'A folding altarpiece of three red glass panels in thorned steel',
      toy: 'This one is a sketch. The real one renders a GIF you drop into OBS.',
      name: 'banesocials',
      kind: 'Overlay and panel creator',
      status: 'LIVE',
      tagline: 'Animated socials overlays and panels.',
      body: 'Pick your platforms and a look; it cycles through them with the transition you like. Render a GIF and drop it into OBS as an image source: it loops on its own.',
      points: [
        'Same studio look as Nameflare and Banechat',
      ],
      tech: ['JavaScript', 'GIF'],
      media: { video: 'img/works/banesocials.mp4', image: 'img/works/banesocials.webp', alt: 'banesocials playing a socials overlay that cycles through platforms' },
      links: [
        ['Visit', 'https://socials.bxne.dev'],
      ],
    },
  ],

  services: {
    lead: 'I build custom overlays for streams and set up streaming servers on hardware you own. Every job starts with a message on Discord.',
    /* proof: the works (by id) each offer is built on; they link to their spreads in Works. */
    offers: [
      {
        name: 'Custom overlays',
        pitch: 'Overlays made for your stream and your look, built as browser sources that drop straight into OBS.',
        points: ['Chat, panels and socials scenes', 'Matched to your branding', 'Built on the same engines as Banechat and banesocials'],
        proof: ['banechat', 'banesocials'],
      },
      {
        name: 'Streaming servers',
        pitch: 'Streaming plumbing set up and run on hardware you own, so you are not renting it from someone else.',
        points: ['Ingest servers for RTMP, SRT and WebRTC', 'Private watch portals and recordings', 'Public access through tunnels, no port forwarding'],
        proof: ['toolkit'],
      },
      {
        name: 'Custom websites',
        pitch: 'One-off sites for a special event or for you, designed and built from scratch.',
        points: ['Special event sites, like tournaments', 'Personal sites and portfolios, like this one', 'No templates, and no two the same'],
        proof: [],
      },
    ],
    /* The first message, which a visitor writes by choosing its words. Every [slot] in `text` is
       replaced by that slot's options; `many` lets more than one be on. */
    /* `sites`: the wants that are not about a stream, so next/ leaves out where you stream. */
    note: {
      sites: ['a special event site', 'a personal site'],
      heading: 'Write the first message',
      text: 'Hi! I stream on [where]. I need [what], and [look]. [when]',
      slots: {
        where: { label: 'Where you stream', many: true, options: ['Twitch', 'Kick', 'YouTube', 'TikTok'] },
        what: { label: 'What you want', options: ['a chat overlay', 'socials panels', 'a whole set of overlays', 'a streaming server', 'a special event site', 'a personal site'] },
        look: { label: 'Your look', options: ['I have a logo and colors', 'I want it to match a stream I like', 'I have no look yet'] },
        when: { label: 'When', options: ['There is no rush.', 'I need it soon.'] },
      },
      copy: 'Copy the message',
      copied: 'Copied. Paste it on Discord.',
      failed: 'Could not copy. Select the text instead.',
    },
    cta: ['Start on Discord', 'https://discord.gg/ZHJteV3gqA'],
  },

  contact: {
    heading: 'SAY HI',
    body: 'Got a project, a bug report or an idea? Message me on Discord. For anything about the code, open an issue on GitHub.',
    links: [
      ['GitHub', 'b-x-n-e', 'https://github.com/b-x-n-e'],
      ['Discord', 'join the server', 'https://discord.gg/ZHJteV3gqA'],
      ['Nameflare', 'nameflare.bxne.dev', 'https://nameflare.bxne.dev'],
      ['Banechat', 'chat.bxne.dev', 'https://chat.bxne.dev'],
      ['banesocials', 'socials.bxne.dev', 'https://socials.bxne.dev'],
    ],
  },

  /* Ways to give. One with a `link` opens it; one without is copied when you click it.
     `scan` is what its QR code holds (the link, if there is one; up to 58 characters). One with
     neither shows its `value` on a banknote instead. `note` goes under the value. */
  donate: {
    body: 'Donating helps support me and my projects.',
    ways: [
      { name: 'StreamElements', value: 'bxne0', link: 'https://streamelements.com/bxne0/tip' },
      { name: 'GitHub Sponsors', value: 'b-x-n-e', link: 'https://github.com/sponsors/b-x-n-e' },
      { name: 'Cash App', value: '$israel', note: 'chill it was available' },
      { name: 'Bitcoin', value: 'bc1q42zny3nsqfcj5p336gk7rcqjhjvv3ufy4y6sep', scan: 'bitcoin:bc1q42zny3nsqfcj5p336gk7rcqjhjvv3ufy4y6sep' },
      { name: 'Ethereum', value: '0x6B57f42a2b82feFc92356546786580f247FdB754', scan: '0x6B57f42a2b82feFc92356546786580f247FdB754' },
      { name: 'Solana', value: 'BqbhDNxEcAFU71X7WwnreCsnQ98pNGZQTC57rJwqVGgK', scan: 'BqbhDNxEcAFU71X7WwnreCsnQ98pNGZQTC57rJwqVGgK' },
    ],
  },
};

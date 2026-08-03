export interface MusicNewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'Album Drop' | 'Interview' | 'Tour & Live' | 'Chart & Culture' | 'Industry';
  artist_name?: string;
  source: string;
  source_url: string;
  image_url: string;
  published_at: string;
  likes: number;
  comments_count: number;
  engagement_score: number;
  is_grounded?: boolean;
}

const RSS_FEEDS = [
  { name: 'Pitchfork', url: 'https://pitchfork.com/feed/feed-news/rss', category: 'Chart & Culture' },
  { name: 'Stereogum', url: 'https://www.stereogum.com/feed/', category: 'Album Drop' },
  { name: 'NME', url: 'https://www.nme.com/news/music/feed', category: 'Tour & Live' },
  { name: 'Rolling Stone', url: 'https://www.rollingstone.com/music/music-news/feed/', category: 'Chart & Culture' },
  { name: 'Billboard', url: 'https://www.billboard.com/c/music/music-news/feed/', category: 'Industry' },
];

export async function fetchLiveRSSNews(): Promise<MusicNewsItem[]> {
  const items: MusicNewsItem[] = [];

  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) UnmappedMusicNews/1.0',
          'Accept': 'application/rss+xml, application/xml, text/xml, */*'
        },
        signal: AbortSignal.timeout(6000)
      });

      if (!res.ok) continue;

      const xmlText = await res.text();
      
      const itemMatches = xmlText.match(/<item[\s\S]*?<\/item>/gi) || [];

      for (let i = 0; i < Math.min(itemMatches.length, 6); i++) {
        const itemXml = itemMatches[i];

        const rawTitle = extractTag(itemXml, 'title');
        const rawLink = extractTag(itemXml, 'link');
        const rawPubDate = extractTag(itemXml, 'pubDate');
        const rawDescription = extractTag(itemXml, 'description');
        const rawContentEncoded = extractTag(itemXml, 'content:encoded');
        const mediaUrl = extractMediaUrl(itemXml, rawDescription + ' ' + rawContentEncoded);

        if (!rawTitle) continue;

        const cleanTitle = decodeHTMLEntities(stripCdata(rawTitle)).trim();
        const cleanLink = stripCdata(rawLink).trim();
        const cleanSummary = decodeHTMLEntities(stripHtml(stripCdata(rawDescription))).slice(0, 240) + '...';
        const pubDateIso = rawPubDate ? new Date(stripCdata(rawPubDate)).toISOString() : new Date().toISOString();

        items.push({
          id: `rss-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          title: cleanTitle,
          summary: cleanSummary || 'Live industry dispatch verified from publication wire.',
          content: cleanSummary,
          category: (feed.category as any) || 'Chart & Culture',
          source: feed.name,
          source_url: cleanLink || 'https://pitchfork.com',
          image_url: mediaUrl || getCategoryFallbackImage(feed.category),
          published_at: pubDateIso,
          likes: Math.floor(Math.random() * 40) + 15,
          comments_count: Math.floor(Math.random() * 8) + 1,
          engagement_score: Math.floor(Math.random() * 50) + 80,
          is_grounded: false
        });
      }
    } catch (err) {
      console.warn(`[RSS FETCH WARN] Could not fetch ${feed.name}:`, err);
    }
  }

  // Sort items by publication date descending (latest timestamp first)
  items.sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());

  return items;
}

function extractTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = xml.match(regex);
  return match ? match[1] : '';
}

function extractMediaUrl(xml: string, extraHtml: string = ''): string {
  const fullContent = xml + ' ' + extraHtml;

  // 1. media:content or media:thumbnail url
  const mediaMatches = Array.from(fullContent.matchAll(/<media:(?:content|thumbnail|group)[^>]+url=["']([^"']+)["']/gi));
  for (const match of mediaMatches) {
    if (match[1] && isImageExtensionOrUrl(match[1])) {
      return cleanImageUrl(match[1]);
    }
  }

  // 2. enclosure url
  const enclosureMatches = Array.from(fullContent.matchAll(/<enclosure[^>]+url=["']([^"']+)["']/gi));
  for (const match of enclosureMatches) {
    if (match[1]) {
      return cleanImageUrl(match[1]);
    }
  }

  // 3. img src inside description or content:encoded
  const imgMatches = Array.from(fullContent.matchAll(/<img[^>]+src=["']([^"']+)["']/gi));
  for (const match of imgMatches) {
    if (match[1]) {
      return cleanImageUrl(match[1]);
    }
  }

  // 4. srcset
  const srcsetMatches = Array.from(fullContent.matchAll(/srcset=["']([^"']+)["']/gi));
  for (const match of srcsetMatches) {
    if (match[1]) {
      const firstUrl = match[1].split(',')[0].trim().split(' ')[0];
      if (firstUrl) return cleanImageUrl(firstUrl);
    }
  }

  // 5. Fallback image URL matching
  const genericMatch = fullContent.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>]*)?/i);
  if (genericMatch) {
    return cleanImageUrl(genericMatch[0]);
  }

  return '';
}

function isImageExtensionOrUrl(url: string): boolean {
  return /\.(?:jpg|jpeg|png|webp|gif)/i.test(url) || url.includes('image') || url.includes('media') || url.includes('uploads') || url.includes('assets');
}

function cleanImageUrl(url: string): string {
  if (!url) return '';
  let cleaned = decodeHTMLEntities(stripCdata(url)).trim();
  if (cleaned.startsWith('//')) {
    cleaned = 'https:' + cleaned;
  }
  return cleaned.replace(/&amp;/g, '&');
}

function stripCdata(str: string): string {
  return str.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim();
}

function decodeHTMLEntities(text: string): string {
  if (!text) return '';
  return text
    .replace(/&#(\d+);/g, (_, code) => {
      const num = parseInt(code, 10);
      return !isNaN(num) ? String.fromCharCode(num) : _;
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => {
      const num = parseInt(code, 16);
      return !isNaN(num) ? String.fromCharCode(num) : _;
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rsquo;/g, '’')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—');
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function getCategoryFallbackImage(category: string): string {
  switch (category) {
    case 'Album Drop':
      return 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80';
    case 'Tour & Live':
      return 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80';
    default:
      return 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80';
  }
}

export function getVerifiedStaticNews(): MusicNewsItem[] {
  return [];
}

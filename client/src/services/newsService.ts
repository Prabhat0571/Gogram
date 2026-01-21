import axios from 'axios';

// GNews API Configuration
const API_KEY = import.meta.env.VITE_GNEWS_API_KEY;
const BASE_URL = 'https://gnews.io/api/v4';

// Debug log to check if API key is loaded
console.log('GNews API Key:', API_KEY ? 'Loaded' : 'Not loaded');

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  url: string;
  image: string | null;
  publishedAt: string;
  source: {
    name: string;
    url: string;
  };
}

// Cache for storing API responses
let newsCache: {
  data: NewsArticle[];
  timestamp: number;
} | null = null;

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

/**
 * Fetches top headlines from GNews API
 */
export const fetchNews = async (): Promise<NewsArticle[]> => {
  // Return cached data if it's still valid
  if (newsCache && Date.now() - newsCache.timestamp < CACHE_DURATION) {
    return newsCache.data;
  }

  // Use mock data if no API key is provided
  if (!API_KEY) {
    console.warn('No GNews API key provided. Using mock data.');
    return getMockNews();
  }

  try {
    const response = await axios.get(`${BASE_URL}/top-headlines`, {
      params: {
        token: API_KEY,
        lang: 'en',
        max: 5, // Limit to 5 articles
        topic: 'technology', // Focus on technology news
      },
    });

    // Transform the API response to match our NewsArticle type
    const articles: NewsArticle[] = response.data.articles.map((article: any, index: number) => ({
      id: `article-${index}-${Date.now()}`,
      title: article.title,
      description: article.description,
      content: article.content || article.description,
      url: article.url,
      image: article.image || null,
      publishedAt: article.publishedAt,
      source: {
        name: article.source?.name || 'Unknown Source',
        url: article.source?.url || '',
      },
    }));

    // Update cache
    newsCache = {
      data: articles,
      timestamp: Date.now(),
    };

    return articles;
  } catch (error) {
    console.error('Error fetching news from GNews:', error);
    // Return mock data if the API call fails
    return getMockNews();
  }
};

// Fallback mock data in case of API failure
const getMockNews = (): NewsArticle[] => [
  {
    id: '1',
    title: 'Latest in Technology',
    description: 'Stay updated with the latest technology trends and news.',
    content: 'Technology is evolving rapidly. Stay tuned for more updates.',
    url: '#',
    image: 'https://source.unsplash.com/random/400x200/?technology',
    publishedAt: new Date().toISOString(),
    source: { name: 'Tech News', url: '#' },
  },
  {
    id: '2',
    title: 'AI Breakthroughs',
    description: 'New advancements in artificial intelligence are changing the tech landscape.',
    content: 'AI is transforming industries with new innovations.',
    url: '#',
    image: 'https://source.unsplash.com/random/400x200/?ai',
    publishedAt: new Date().toISOString(),
    source: { name: 'AI Today', url: '#' },
  },
];

export default { fetchNews };

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchNews, NewsArticle } from '../services/newsService';
import { formatDistanceToNow } from 'date-fns';

export const NewsFeed = () => {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadNews = async () => {
      try {
        const data = await fetchNews();
        setNews(data);
        setError(null);
      } catch (err) {
        console.error('Failed to load news:', err);
        setError('Failed to load news. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadNews();
  }, []);

  if (loading) {
    return (
      <div className="w-[28rem] xl:w-[32rem] p-4 hidden lg:block">
        <div className="bg-gray-900 rounded-xl p-5 sticky top-4">
          <h2 className="text-2xl font-bold mb-5 text-white border-b border-gray-800 pb-3">Trending News</h2>
          <div className="space-y-5">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-40 bg-gray-800 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-[28rem] xl:w-[32rem] p-4 hidden lg:block">
        <div className="bg-gray-900 rounded-xl p-5 sticky top-4">
          <h2 className="text-2xl font-bold mb-5 text-white border-b border-gray-800 pb-3">Trending News</h2>
          <div className="p-5 text-center text-gray-400 bg-gray-800/50 rounded-lg">
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[28rem] xl:w-[32rem] p-4 hidden lg:block">
      <div className="bg-gray-900 rounded-xl p-5 sticky top-4">
        <h2 className="text-2xl font-bold mb-5 text-white border-b border-gray-800 pb-3">Trending News</h2>
        <div className="space-y-5">
          <AnimatePresence>
            {news.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gray-800 p-5 rounded-xl hover:bg-gray-750 transition-all duration-300 cursor-pointer group"
              >
                {item.image && (
                  <div className="mb-4 overflow-hidden rounded-xl">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-40 xl:h-48 object-cover rounded-xl group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        // Hide image if it fails to load
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-white line-clamp-2 group-hover:text-blue-400 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-gray-300 text-sm line-clamp-3">
                    {item.description}
                  </p>
                  <div className="flex justify-between items-center pt-2 text-sm">
                    <span className="bg-blue-900/30 text-blue-400 px-3 py-1 rounded-full text-xs font-medium">
                      {item.source.name}
                    </span>
                    <span 
                      className="text-gray-500 text-xs" 
                      title={new Date(item.publishedAt).toLocaleString()}
                    >
                      {formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

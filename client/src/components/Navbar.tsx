import { useAuth } from '../hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiHome, FiMessageSquare, FiSearch, FiBell, FiUser, FiLogOut, FiSun, FiMoon } from 'react-icons/fi';
import { useState, useEffect } from 'react';

const navItems = [
  { path: '/feed', icon: <FiHome />, label: 'Feed' },
  { path: '/chat', icon: <FiMessageSquare />, label: 'Chats' },
  { path: '/notifications', icon: <FiBell />, label: 'Notifications' }
];

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    // Check for saved theme preference or use system preference
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('darkMode');
      if (savedTheme) return JSON.parse(savedTheme);
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Apply dark mode class to document and set background color
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark:bg-black', 'transition-colors', 'duration-300');
      document.body.classList.remove('bg-white');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.add('bg-white', 'transition-colors', 'duration-300');
      document.body.classList.remove('dark:bg-black');
    }
    // Save preference to localStorage
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="bg-black dark:bg-black text-white p-4 transition-colors duration-300 relative z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* Logo */}
        <div 
          className="flex items-center space-x-2 cursor-pointer"
          onClick={() => navigate('/feed')}
        >
          <div className="bg-blue-600 w-8 h-8 rounded flex items-center justify-center text-white font-bold">
            G
          </div>
          <span className="font-bold">GOBOOK</span>
        </div>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center space-x-4">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex items-center space-x-2 px-3 py-2 rounded ${
                isActive(item.path) ? 'bg-gray-800' : 'hover:bg-gray-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Right Side */}
        <div className="flex items-center space-x-4">
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full hover:bg-black transition-colors"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? (
              <FiSun className="text-yellow-300" size={20} />
            ) : (
              <FiMoon className="text-gray-400" size={20} />
            )}
          </button>
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center space-x-2"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.username}
                    className="w-8 h-8 rounded-full"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                    {user?.username?.[0]?.toUpperCase()}
                  </div>
                )}
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded shadow-lg z-50">
                  <div className="p-2">
                    <button
                      onClick={() => {
                        navigate(`/${user.username}`);
                        setShowUserDropdown(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-700 rounded flex items-center space-x-2"
                    >
                      <FiUser />
                      <span>Profile</span>
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-gray-700 rounded flex items-center space-x-2"
                    >
                      <FiLogOut />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex space-x-2">
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 hover:bg-gray-800 rounded"
              >
                Log in
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded"
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
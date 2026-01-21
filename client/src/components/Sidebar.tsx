import { useNavigate } from 'react-router-dom';
import { FiHome, FiMessageSquare, FiBell, FiUser, FiPlus } from 'react-icons/fi';

export const Sidebar = () => {
  const navigate = useNavigate();
  const navItems = [
    { icon: <FiHome size={20} />, label: 'Home', path: '/feed' },
    { icon: <FiMessageSquare size={20} />, label: 'Chats', path: '/chat' },
    { icon: <FiBell size={20} />, label: 'Notifications', path: '/notifications' },
    { icon: <FiUser size={20} />, label: 'Profile', path: '/profile' },
  ];

  return (
    <div className="w-64 p-4 hidden lg:block">
      <div className="bg-gray-900 rounded-xl p-4 sticky top-4">
        <h2 className="text-xl font-bold mb-6 text-white">Navigation</h2>
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <button
                onClick={() => navigate(item.path)}
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-800 text-gray-200 hover:text-white transition-colors"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            </li>
          ))}
          <li className="pt-2">
            <button
              onClick={() => navigate('/create-post')}
              className="w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
            >
              <FiPlus />
              <span>Create Post</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
};

import React from 'react';
import { NavLink } from 'react-router-dom';

const Header: React.FC = () => {
  const getNavLinkClass = ({ isActive }: { isActive: boolean }) => {
    return `
      px-4 py-2 font-medium transition-colors duration-300
      ${isActive
        ? 'text-white bg-orange-500 rounded-lg shadow-md'
        : 'text-gray-700 hover:text-orange-500 hover:bg-gray-100 rounded-lg'
      }
    `;
  };

  return (
    <header className="p-4 bg-white shadow-lg rounded-xl flex justify-center space-x-4">
      <nav className="flex space-x-4">
        <NavLink to="/" className={getNavLinkClass}>
          Home
        </NavLink>
        <NavLink to="/urine-test" className={getNavLinkClass}>
          Urine Test
        </NavLink>
        <NavLink to="/prescription" className={getNavLinkClass}>
          Prescription Upload
        </NavLink>
        <NavLink to="/report" className={getNavLinkClass}>
          Report Upload
        </NavLink>
      </nav>
    </header>
  );
};

export default Header;

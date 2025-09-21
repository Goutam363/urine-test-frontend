import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';

const Layout: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-100 p-4">
      <div className="container mx-auto max-w-4xl">
        <Header/>
        <main className="flex-1 my-8">
          <Outlet />
        </main>
      </div>
      <Footer/>
    </div>
  );
};

export default Layout;
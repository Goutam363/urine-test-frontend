import React from 'react';

const Home: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-800">
        स्वागत है आपका मिटानिन में!
      </h1>
      <p className="mt-4 text-lg md:text-xl text-gray-600">
        (Welcome to Mitanin)
      </p>
    </div>
  );
};

export default Home;
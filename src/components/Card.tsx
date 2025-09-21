import React from "react";

interface CardProps {
  title: string;
  selected: boolean;
  onClick: () => void;
}

const Card: React.FC<CardProps> = ({ title, selected, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`cursor-pointer rounded-2xl border-4 p-6 text-center shadow-lg transition-transform transform hover:scale-105 
        ${selected ? "border-orange-500 bg-orange-50" : "border-transparent bg-white"}`}
    >
      <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
    </div>
  );
};

export default Card;

import React from "react";

interface FabProps {
  onClick: () => void;
  icon: React.ReactNode;
  label?: string;
  ariaLabel?: string;
}

/**
 * Material Design 3 Floating Action Button (FAB).
 */
export const Fab: React.FC<FabProps> = ({ onClick, icon, label, ariaLabel }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="md-fab"
      aria-label={ariaLabel || label || "Action"}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
};

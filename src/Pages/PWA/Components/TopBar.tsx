import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { FindmoreModal } from "./FindmoreModal";
import "./TopBar.css";

export const TopBar = () => {
  const [finderOpen, setFinderOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <header className="pwa-topbar">
        <Link to="/home" className="pwa-brand" aria-label="iFeed Home">
          <span className="pwa-brand-slashes" aria-hidden="true">
            <span />
            <span />
          </span>
          <span className="pwa-brand-word">iFeed</span>
        </Link>

        <button
          type="button"
          className="pwa-findmore-btn"
          onClick={() => setFinderOpen(true)}
          aria-label="FindMore"
        >
          <BookOpen size={15} strokeWidth={2.1} />
          <span>FindMore</span>
        </button>
      </header>

      <FindmoreModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        onSelectVerse={({ chapter, surah, verse }) => {
          navigate(`/home?chapter=${chapter}&verse=${verse}&surah=${encodeURIComponent(surah)}`);
        }}
        onSelectUmmah={() => {
          navigate("/ummah");
        }}
      />
    </>
  );
};

export default TopBar;

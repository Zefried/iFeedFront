import "./SavedScreen.css";
import "./SavedScreen.response.css";

export const SavedScreen = () => {
  return (
    <section className="saved-screen">
      <div className="saved-placeholder-card">
        <h2 className="saved-heading">Saved</h2>
        <p className="saved-copy">Your bookmarked cards will appear here.</p>
      </div>
    </section>
  );
};

export default SavedScreen;

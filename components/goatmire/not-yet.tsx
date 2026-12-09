/**
 * Stands where the player will be for a talk that is not out yet: the
 * thumbnail if Bold has one, and the words. Nothing here can be played.
 */
export function NotYet({
  dialect,
  thumbnail,
  meta,
}: {
  dialect: "y25" | "y26";
  thumbnail?: string | null;
  meta: React.ReactNode;
}) {
  return (
    <div className={`g-watch is-${dialect} solo`}>
      <div className="g-main">
        <div className="g-player g-notyet">
          {thumbnail ? <img src={thumbnail} alt="" /> : <span />}
          <p>Not published yet</p>
        </div>
        <div className="g-meta">{meta}</div>
      </div>
    </div>
  );
}

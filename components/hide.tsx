'use client';
/** Leaves at once: ends the session and swaps this page for a weather search, so Back does not return here. */
export function HideButton() {
  return (
    <button type="button" className="chip hide" onClick={() => {
      navigator.sendBeacon('/api/leave');
      document.body.style.visibility = 'hidden';
      location.replace('https://www.google.com/search?q=weather');
    }}>Hide this</button>
  );
}

// Tracking box shown on the home page. It sends the visitor to /track/<id>,
// where the tracking page loads the shipment.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function TrackBox() {
  const [id, setId] = useState('');
  const navigate = useNavigate();

  function submit(e) {
    e.preventDefault();
    const clean = id.trim().toUpperCase();
    if (clean) navigate(`/track/${encodeURIComponent(clean)}`);
  }

  return (
    <form className="site-trackbox" onSubmit={submit}>
      <input
        aria-label="Tracking ID"
        placeholder="Enter tracking ID, e.g. SHP-GNR7F3UB"
        value={id}
        onChange={(e) => setId(e.target.value)}
      />
      <button className="site-btn primary">Track</button>
    </form>
  );
}

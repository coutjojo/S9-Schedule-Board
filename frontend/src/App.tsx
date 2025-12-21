import { useEffect, useState } from "react";
import "./App.css";

type Train = {
  destination: string;
  org_departure: string;
  real_departure: string;
};

type ApiResponse = {
  station_id: string;
  trains: Train[];
};

function formatTime(time: string) {
  if (time.length !== 4) return time;
  return `${time.slice(0, 2)}:${time.slice(2, 4)}`;
}


export default function App() {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDepartures = async () => {
    try {
      const res = await fetch("http://192.168.0.58:8000/api/departures");
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setData(json);
      setLoading(false);
    } catch (err) {
      console.error(err);
    }
  };

  // initial load + 5 minute refresh
  useEffect(() => {
    fetchDepartures();
    const interval = setInterval(fetchDepartures, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading || !data) {
    return <div className="loading">Loading departures…</div>;
  }

  const karlsruhe = data.trains.filter(t =>
    t.destination.toLowerCase().includes("karlsruhe")
  );

  const others = data.trains.filter(
    t => !t.destination.toLowerCase().includes("karlsruhe")
  );

  return (
    <div className="container">
      <h1>Departures Schwetzingen Nordstadt</h1>
      <div className="columns">
        <DepartureColumn title="➡ Karlsruhe" trains={karlsruhe} />
        <DepartureColumn title="➡ Mannheim" trains={others} />
      </div>
    </div>
  );
}

function DepartureColumn({
  title,
  trains,
}: {
  title: string;
  trains: Train[];
}) {
  return (
    <div className="column">
      <h2>{title}</h2>
      {trains.length === 0 && <p className="empty">No departures</p>}

      {trains.map((train, i) => {
        const delayed = train.org_departure !== train.real_departure;

        return (
          <div key={i} className={`row ${delayed ? "delayed" : ""}`}>
            <div className="destination">{train.destination}</div>
            <div className="times">
              <span className="org">{formatTime(train.org_departure)}</span>
              <span className="arrow">➡</span>
              <span className="real">{formatTime(train.real_departure)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

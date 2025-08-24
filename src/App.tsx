import { useState, useEffect } from "react";
import { parse } from "fast-xml-parser";
import { FaTrain } from "react-icons/fa"; // Icons für Zugtyp, installiere: npm i react-icons

const API_URL = "https://apis.deutschebahn.com/db-api-marketplace/apis/timetables/v1/plan/";

type Departure = {
  id: string;
  destination: string;
  departureTime: string;
  trainType: string;
};

function getTodayString(): string {
  const today = new Date();
  const yy = (today.getFullYear() % 100).toString().padStart(2, "0");
  const mm = (today.getMonth() + 1).toString().padStart(2, "0");
  const dd = today.getDate().toString().padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

function getCurrentHour(): string {
  return new Date().getHours().toString().padStart(2, "0");
}

function formatTime(yyMMddHHMM: string): string {
  // Eingabe: "2508242208" → Ausgabe: "22:08"
  return yyMMddHHMM.slice(-4, -2) + ":" + yyMMddHHMM.slice(-2);
}

async function getDeparturesAtHour(hour: string): Promise<Departure[]> {
  const API_String =
    API_URL + import.meta.env.VITE_STATION_EVA + "/" + getTodayString() + "/" + hour;

  const response = await fetch(API_String, {
    headers: {
      "DB-Api-Key": import.meta.env.VITE_DB_API_KEY,
      "DB-Client-Id": import.meta.env.VITE_DB_CLIENT_ID,
      accept: "application/xml",
    },
  });

  if (!response.ok) throw new Error(`Error ${response.status}`);

  const xmlText = await response.text();
  const jsonData = parse(xmlText, { ignoreAttributes: false });

  const stops = jsonData.timetable?.s;
  if (!stops) return [];

  const stopsArray = Array.isArray(stops) ? stops : [stops];

  return stopsArray.map((s: any) => {
    const path: string = s.dp?.ppth || "";
    const stations = path.split("|");
    const endStation = stations[stations.length - 1] || "";
    const trainType = s.tl?.c || "S"; // Zugtyp aus tl.c (S, RE, IC, ICE)
    return {
      id: s.id,
      destination: endStation,
      departureTime: formatTime(s.dp?.pt || ""),
      trainType,
    };
  });
}

export default function App() {
  const [departures, setDepartures] = useState<Departure[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchDepartures() {
    try {
      setLoading(true);
      const currentHour = getCurrentHour();
      const nextHour = (parseInt(currentHour) + 1).toString().padStart(2, "0");

      const [current, next] = await Promise.all([
        getDeparturesAtHour(currentHour),
        getDeparturesAtHour(nextHour),
      ]);

      // sortiere nach Abfahrtszeit
      const allDepartures = [...current, ...next].sort(
        (a, b) => parseInt(a.departureTime.replace(":", "")) - parseInt(b.departureTime.replace(":", ""))
      );

      setDepartures(allDepartures);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDepartures();
    const interval = setInterval(fetchDepartures, 30000); // 30s Refresh
    return () => clearInterval(interval);
  }, []);

  const typeColors: Record<string, string> = {
    S: "bg-blue-200",
    RE: "bg-green-200",
    IC: "bg-yellow-200",
    ICE: "bg-red-200",
  };

  return (
    <div className="p-8 font-sans">
      <h1 className="text-3xl font-bold mb-6">🚆 Abfahrten Schwetzingen Nordstadt</h1>
      {loading && <p>Lade Daten...</p>}
      {!loading && departures.length === 0 && <p>Keine Abfahrten gefunden.</p>}
      {!loading && departures.length > 0 && (
        <table className="min-w-full border border-gray-300 shadow-lg">
          <thead>
            <tr className="bg-gray-300">
              <th className="border px-4 py-2">Zeit</th>
              <th className="border px-4 py-2">Endstation</th>
              <th className="border px-4 py-2">Zugtyp</th>
            </tr>
          </thead>
          <tbody>
            {departures.map((d, i) => (
              <tr
                key={d.id}
                className={`${i % 2 === 0 ? "bg-gray-50" : "bg-white"} hover:bg-gray-100`}
              >
                <td className="border px-4 py-2 font-mono">{d.departureTime}</td>
                <td className="border px-4 py-2">{d.destination}</td>
                <td className={`border px-4 py-2 ${typeColors[d.trainType] || "bg-gray-200"} text-center`}>
                  <FaTrain className="inline mr-1" />
                  {d.trainType}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

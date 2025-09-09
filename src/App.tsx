import { useState, useEffect } from "react";
import { XMLParser } from "fast-xml-parser";
import { FaTrain } from "react-icons/fa"; // Icons für Zugtyp, installiere: npm i react-icons
import {getTodayString,getCurrentHour,formatTime} from "./Date_Util"
const API_URL = "https://apis.deutschebahn.com/db-api-marketplace/apis/timetables/v1/plan/";

type Departure = {
  id: string;
  destination: string;
  departureTime: string;
  trainType: string;
};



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
  const parser = new XMLParser({ ignoreAttributes: false });
  const jsonData = parser.parse(xmlText);

 
  
  const stops = jsonData.timetable?.s;
  if (!stops) return [];

  const stopsArray = Array.isArray(stops) ? stops : [stops];
  const formatet_stops_Array = stopsArray.map((s: any) => {
  console.log(s)
  const path: string = s["dp"]["@_ppth"]||"error";
  const stations = path.split("|");
  const endStation = stations[stations.length - 1] || "";
  console.log(endStation)

  const trainType = s.tl?.["@_c"] || "S"; // e.g. S, RE, IC, ICE
  const departureTime = formatTime(s.dp?.["@_pt"] || "");

  return {
    id: s["@_id"],
    destination: endStation,
    departureTime,
    trainType,
  };
});
  console.log(formatet_stops_Array)
  return formatet_stops_Array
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

from fastapi import FastAPI, HTTPException
from dotenv import load_dotenv
import os
from datetime import datetime
import json
import deutsche_bahn_api  as api
from deutsche_bahn_api.train import Train
from fastapi.middleware.cors import CORSMiddleware

# Load .env
load_dotenv()
STATION_EVA = os.getenv("STATION_EVA")
API_KEY = os.getenv("API_KEY")
CLIENT_KEY = os.getenv("CLIENT_KEY")

if not API_KEY or not CLIENT_KEY:
    raise RuntimeError("API_KEY and CLIENT_KEY must be set in .env")

app = FastAPI(title="Deutsche Bahn Timetable Changes API")


origins = [
    "http://localhost:5173",
    "http://192.168.0.58:5173",
    "http://192.168.0.58:3000",
     "*"  # optional, allows all origins
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
station =api.station.Station(
    NAME="Schwetzingen Nordstadt",
    EVA_NR=STATION_EVA,
    DS100="",
    IFOPT="",
    Verkehr="",
    Laenge="",
    Breite="",
    Betreiber_Name="",
    Betreiber_Nr="",
    Status=""
)

def alreadyGone(train):
    now = datetime.now()
    print(train["train_changes"].__dict__)
    if "departure"  in train["train_changes"].__dict__: 
        departure_time = datetime.strptime(train["train_changes"].departure, "%y%m%d%H%M")
    else :
        departure_time = datetime.strptime(train["departure"], "%y%m%d%H%M")
    if departure_time < now:
        print(f"Train left {departure_time}")
        return True
    else:
        print(f"Train will depart in {departure_time}")
        return False
    

def get_Destination(train):
    return train["stations"].split("|")[-1]


def get_real_Departure(train): 
     if "departure"  in train["train_changes"].__dict__: 
        return str(train["train_changes"].departure)[-4:]
     else :
        return str(train["departure"])[-4:]


def getRelevantData(trains:list[any]):
    res = []
    for train in trains:
        if (not alreadyGone(train)):
            relevant_train_data = {
                "destination": get_Destination(train),
                "org_departure": str(train["departure"])[-4:],
                "real_departure": get_real_Departure(train)
            }
            res.append(relevant_train_data)
    return res


@app.get("/api/departures")
async def get_timetable_changes():
    """
    Get timetable changes for a specific station.
    """
    api_authentication = api.ApiAuthentication(CLIENT_KEY, API_KEY)
    #if(not api_authentication.test_credentials()):
    #    return {"ERROR":"CREDENTIALS FAILED"}

    timetable_helper = api.TimetableHelper(station, api_authentication)
    trains_in_this_hour = timetable_helper.get_timetable()
    trains_with_changes = timetable_helper.get_timetable_changes(trains_in_this_hour)

    trains_in_next_hour = timetable_helper.get_timetable(datetime.now().hour+1)
    trains_with_changes.extend(timetable_helper.get_timetable_changes(trains_in_next_hour))

    trains_in_next_hour = timetable_helper.get_timetable(datetime.now().hour-1)
    trains_with_changes.extend(timetable_helper.get_timetable_changes(trains_in_next_hour))

    trains_json = [train.__dict__ for train in trains_with_changes]

    formatted_Trains = getRelevantData(trains_json)


    return {"station_id": STATION_EVA, "trains": formatted_Trains}

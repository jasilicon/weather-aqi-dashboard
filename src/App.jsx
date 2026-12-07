import { useState, useEffect} from 'react';
const QUICK_CITIES = ["Bengaluru","Coimbatore","Chennai","Delhi","Mumbai"];
const STORAGE_KEY = "weather_saved_cities";

function getAqiInfo(score){
  if(score==null){
    return{
      label: "Unavailable",
      textColor:"text-slate-400",
      badgetStyle:"bg-slate-800 text-slate-300 border-slate-700"
    };
  }
  if(score<=50){
    return{
      label:"Good",
      textColor:"text-emerald-400",
      badgetStyle:"bg-emerald-500/15 text-emerald-300 border-emerald-500"
    };
  }
  if(score<=100){
    return{
      label:"Moderate",
      textColor:"text-yellow-400",
      badgetStyle:"bg-yellow-500/15 text-yellow-500 border-yellow-500"
    };
  }
  if(score<=150){
    return{
      label:"Unhealthy (Sensitive)",
      textColor:"text-orange-400",
      badgetStyle:"bg-orange-500/15 text-orange-300 border-orange-500"
    };
  }
  if(score<=200){
    return{
      label:"Unhealthy",
      textColor:"text-rose-400",
      badgetStyle:"bg-rose-500/15 text-rose-300 border-rose-300"
    };
  }
  if(score<=300){
    return{
      label:"Very Unhealthy",
      textColor:"text-purple-400",
      badgetStyle:"bg-purple-500/15 text-purple-300 border-purple-300"
    };
  }

  return{
    label:"Hazardous",
    textColor:"text-red-400",
    badgetStyle:"bg-red-500/15 text-red-300 border-red-300"
  };
}

function App() {
  const [query,setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState('');
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [aqi, setAqi] = useState(null);
  const [status, setStatus] = useState("empty");
  const [errorMessage, setErrorMessage] = useState("");

  const [retryCount, setRetryCount] = useState(0);
  
  const [activeTab, setActiveTab] = useState("overview");
  const [savedCities, setSavedCities] = useState(()=>{
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved? JSON.parse(saved) : [];
    } catch {
      return[];
    }
  });

  useEffect(()=>{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCities));
  },[savedCities]);

  useEffect(()=>{
      if(!selectedCity) {
        setStatus("empty");
        setErrorMessage("");
        setLocation(null);
        setWeather(null);
        setAqi(null);
        return;
      }
    // console.log(retryCount);
      const controller = new AbortController();
      const { signal } = controller;

      async function fetchData() {

        setStatus("loading");
        setErrorMessage("");
        try {
            const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(selectedCity)}&count=1&language=en&format=json`;
            
            const response = await fetch(url, { signal });
            if(!response.ok){
              throw new Error("Could not reach the location server");
            }

            const data = await response.json();
            const firstMatch = data.results?.[0];
            if(!firstMatch){
              throw new Error(`No city found matching ${selectedCity}.`);
            }
            const {latitude, longitude} = firstMatch;
            
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m`;
            const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone`;
            
            const [weatherRes, aqiRes] = await Promise.all([
              fetch(weatherUrl, { signal }),
              fetch(aqiUrl, {  signal }),
            ]);

            if(!weatherRes.ok || !aqiRes.ok){
              throw new Error("Weather or AQI server is temporarily unavailable.");
            }
            const [weatherData, aqiData] = await Promise.all([
            weatherRes.json(),
            aqiRes.json(),
          ]);

            setLocation(firstMatch);
            setWeather(weatherData.current);
            setAqi(aqiData.current);
            setStatus("success");
        } catch (error) {
          if(error.name == "AbortError"){
            return;
          }
            setStatus("error");
            setErrorMessage(error.message || "Something went wrong. Please try again.");
        }

      }

      fetchData();

      return ()=>{
        controller.abort();
      };

  },[selectedCity, retryCount]);

  function handleSubmit(e){
    e.preventDefault();
    const cleaned = query.trim();
    if(!cleaned) {
      setSelectedCity("");
      return};
    setSelectedCity(cleaned);
  }
  function handleQuickPick(city){
    setQuery(city);
    setSelectedCity(city);
  }

  const isSaved = location ? savedCities.includes(location.name) : false;

  function handleToggleSave(){
    if(!location) return;
    const cityName = location.name;
    if(savedCities.includes(cityName)){
      setSavedCities(savedCities.filter((city)=> city != cityName));
    }else{
      setSavedCities([cityName, ...savedCities]);
    }
  }
  function handleRemoveSaved(cityToRemove){
    setSavedCities(savedCities.filter((city)=>city !== cityToRemove));
  }

  const aqiInfo = getAqiInfo(aqi?.us_aqi);
  return (

  <main className='min-h-screen flex items-center justify-center p-4'>
    <div className='w-full max-w-lg bg-slate-900 rounded-2xl border border-slate-200 p-8 text-center space-y-4'>
      <h1 className='text-3xl font-bold text-sky-400'>
        Weather &amp; AQI Dashboard
      </h1>
      <form className="flex gap-2" onSubmit={handleSubmit}>
        <input type="text"
          value={query}
          onChange={(e)=>setQuery(e.target.value)}
          placeholder='Type a city name.. '
          className='flex-1 border border-slate-400 p-3 rounded-xl'
          />
        <button type='submit'
        className='bg-sky-500 px-3 py-2 rounded-xl hover:bg-sky-400 text-slate-950 cursor-pointer font-semibold'
        >
          Search
        </button>
      </form>
      <div className='flex justify-center gap-2 flex-wrap'>
        {QUICK_CITIES.map((city)=>(
          <button
            key={city}
            type="button"
            onClick={()=>handleQuickPick(city)}
            className='bg-slate-950 text-slate-300 border-slate-700 px-3 py-1 rounded-full text-sm border hover:border-sky-400 '
              >
             {city}
          </button>
        ))}
      </div>
      { savedCities.length > 0 && (
        <div className='space-y-2'>
          <p className='text-xs tracking-wider text-slate-400 uppercase'
          >
            Saved Cities</p>
          <div className='flex justify-center gap-2 flex-wrap'>
            {savedCities.map((city) => (
            <div key={city}
            className='flex items-center gap-1.5 bg-sky-500/10 border border-sky-500/30 text-sky-300 rounded-full px-3 py-1 text-sm '
            >
              <button
              type='button'
              onClick={()=>handleQuickPick(city)}
              className='hover:underline cursor-pointer'
              >
                {city}
              </button>
              <button
              type='button'
              onClick={()=>handleRemoveSaved(city)}
              className='text-slate-400 font-bold hover:text-rose-500 cursor-pointer'

              >
                X
              </button>
            </div>
            ))}
          </div>
        </div>
        )}

      <div className='pt-2'>
        {status==='empty' && (
          <div className='bg-slate-950 border border-slate-800 rounded-xl p-6' >
            <p>No city selected yet.</p>
            <p>Search any city above or tap a quick-pick button to start.</p>
          </div>
          )}
        {status==='error' && (
          <div  className='bg-rose-950/40 border border-rose-800 rounded-xl p-6 space-y-1'>
            <div>
              <p className='text-rose-400 font-semibold'>Something went wrong</p>
              <p className='text-sm text-rose-200'>{errorMessage}</p>
            </div>
            <button type='button' 
            onClick={()=>setRetryCount((c)=>c+1)}
            className='text-sm bg-rose-500 hover:bg-rose-400 text-slate-950 font-semibold rounded-lg px-4 py-2 cursor-pointer'
            >
              Try Again
            </button>
          </div>
          )}
        {status==='loading' && (
          <div className='space-y-4 animate-pulse'>
            <div className='space-y-2 flex flex-col items-center'>
              <div className='h-6 w-44 bg-slate-800 rounded-lg'></div>
              <div className='h-3 w-20 bg-slate-800 rounded'></div>
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div  className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3' >
                <div className='h-3 w-20 bg-slate-800 rounded'></div>
                <div className='h-8 w-24 bg-slate-800 rounded-lg'></div>
                <div className='h-3 w-28 bg-slate-800 rounded'></div>
                <div className='h-3 w-24 bg-slate-800 rounded'></div>
              </div>
              <div  className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3' >
                <div className='h-3 w-24 bg-slate-800 rounded'></div>
                <div className='h-8 w-16 bg-slate-800 rounded-lg'></div>
                <div className='h-3 w-24 bg-slate-800 rounded-full'></div>
                <div className='h-3 w-28 bg-slate-800 rounded'></div>
              </div>
            </div>
          </div>
        )}
        {status==="success" && location && weather && aqi && (
         <div className='space-y-4'>
          <div>
              <h2 className='text-xl font-bold text-slate-100'>
                {location.name}, {location.admin1} 
              </h2>
              <p className='text-xs text-slate-400'>
                {location.country}
              </p>
          </div>

          <button
          type='button'
          onClick={handleToggleSave}
          className={`border cursor-pointer rounded-lg text-xs px-3 py-1.5 font-semibold
            ${
              isSaved ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
              : "bg-slate-950 border-slate-700 text-slate-300 hover:border-sky-400"
            }`}
          >
            {isSaved ? "Saved" : "Save City"}
          </button>

          <div className='grid grid-cols-2 bg-slate-950 p-1 rounded rounded-xl border border-slate-800'>
            <button
            type='button'
            onClick={()=>setActiveTab("overview")}
            className={`font-semibold cursor-pointer text-sm rounded-lg
              ${activeTab==="overview"?'bg-sky-500 text-slate-950':'text-slate-400 hover:text-slate-200'}
              `}
            >
              Overview
            </button>
            <button
            type='button'
            onClick={()=>setActiveTab("aqi")}
            className={`font-semibold cursor-pointer text-sm rounded-lg
              ${activeTab==="aqi"?'bg-sky-500 text-slate-950':'text-slate-400 hover:text-slate-200'}
              `}
            >
              AQI Breakdown
            </button>
          </div>
          
          {activeTab==="overview" && (
            <div className='grid grid-cols-2 gap-3 text-left'>
              <div className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-1'>
                <p className='text-xs text-slate-400 uppercase tracking-wider'>
                  Temperature
                  </p>
                <p className='text-3xl text-sky-400 font-bold'>
                  {weather.temperature_2m}°C
                  </p>
                <p className='text-xs text-slate-300 '>
                 Feels like {weather.apparent_temperature}°C
                </p>
                <p className='text-xs text-slate-400 pt-1'>
                  Humidity: {weather.relative_humidity_2m}%
                  </p>
                <p className='text-xs text-slate-400'>
                  Wind: {weather.wind_speed_10m} km/h
                  </p>
              </div>
              <div className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-1'>
                <p className='text-xs text-slate-400 uppercase tracking-wider'>
                  Air Quality Index AQI</p>

                <p className={`text-3xl font-bold ${aqiInfo.textColor}`}>
                  {aqi.us_aqi ?? "N/A"}</p>

                <span className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full border ${aqiInfo.badgetStyle}`}>
                  {aqiInfo.label}
                </span>
                <p className='text-xs text-slate-400'>
                  PM2.5: {aqi.pm2_5} µg/m³</p>
              </div>
          </div>)}
          {activeTab==="aqi" && (
            <div className='space-y-3 text-left'>
              <div className='bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between'>
                <p className='text-xs text-slate-400 uppercase tracking-wider'>
                  Overall US AQI</p>

                <p className={`text-2xl font-bold ${aqiInfo.textColor}`}>
                  {aqi.us_aqi ?? "N/A"}</p>

                <span className={`text-xs font-medium px-3 py-1 rounded-full border ${aqiInfo.badgetStyle}`}>
                  {aqiInfo.label}
                </span>
              </div>
              <div className='grid grid-cols-2 gap-3'>
                <div className='bg-slate-950 border border-slate-800 rounded-xl p-3.5'>
                  <p className='text-xs text-slate-400'>PM2.5 (Fine Smoke)</p>
                  <p className='text-lg text-slate-100 font-bold mt-1'>{aqi.pm2_5 ?? "N/A"}{" "}</p>
                  <p className='text-xs text-slate-400 font-normal' >µg/m³</p>
                </div>
                <div className='bg-slate-950 border border-slate-800 rounded-xl p-3.5'>
                  <p className='text-xs text-slate-400'>PM10 (Coarse dust)</p>
                  <p className='text-lg text-slate-100 font-bold mt-1'>{aqi.pm10 ?? "N/A"}{" "}</p>
                  <p className='text-xs text-slate-400 font-normal' >µg/m³</p>
                </div>
                <div className='bg-slate-950 border border-slate-800 rounded-xl p-3.5'>
                  <p className='text-xs text-slate-400'>NO₂ (Traffic gas)</p>
                  <p className='text-lg text-slate-100 font-bold mt-1'>{aqi.nitrogen_dioxide ?? "N/A"}{" "}</p>
                  <p className='text-xs text-slate-400 font-normal' >µg/m³</p>
                </div>
                <div className='bg-slate-950 border border-slate-800 rounded-xl p-3.5'>
                  <p className='text-xs text-slate-400'>O₃ (Ground ozone)</p>
                  <p className='text-lg text-slate-100 font-bold mt-1'>{aqi.ozone ?? "N/A"}{" "}</p>
                  <p className='text-xs text-slate-400 font-normal' >µg/m³</p>
                </div>

              </div>
             </div> 
          )}

         </div>
        )}
      </div>
    </div>
  </main>
  
)}

export default App

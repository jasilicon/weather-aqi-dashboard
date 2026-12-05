import { useState, useEffect } from 'react';
const QUICK_CITIES = ["Bengaluru","Coimbatore","Chennai","Delhi","Mumbai"];
function App() {
  const [query,setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState('');
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [aqi, setAqi] = useState(null);
  
  useEffect(()=>{
      if(!selectedCity) {
        setLocation(null);
        setWeather(null);
        setAqi(null);
        return;
      }

      async function fetchData() {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(selectedCity)}&count=1&language=en&format=json`;
        const response = await fetch(url);
        const data = await response.json();
        const firstMatch = data.results?.[0];
        if(!firstMatch){
          setLocation(null);
          setWeather(null);
          setAqi(null);
        }
        const {latitude, longitude} = firstMatch;
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`;
        const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5`;
        const [weatherRes, aqiRes] = await Promise.all([
          fetch(weatherUrl),
          fetch(aqiUrl),
        ]);
        const [weatherData, aqiData] = await Promise.all([
        weatherRes.json(),
        aqiRes.json(),
      ]);

      setLocation(firstMatch);
      setWeather(weatherData.current);
      setAqi(aqiData.current);

      }

      fetchData();

  },[selectedCity]);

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

  return (

  <main className='min-h-screen flex items-center justify-center '>
    <div className='bg-slate-900 rounded-2xl border border-slate-200 p-8 text-center space-y-4'>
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
      <div className='flex justify-center gap-2'>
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

      <div className='pt-2'>
        {location && weather && aqi ? (
         <div className='space-y-4'>
          <div>
              <h2 className='text-xl font-bold text-slate-100'>
                {location.name}, {location.admin1} 
              </h2>
              <p className='text-xs text-slate-400'>
                {location.country}
              </p>
          </div>
          <div>
            <div className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-1'>
              <p className='text-xs text-slate-400 uppercase tracking-wider'>
                Temperature
                </p>
              <p className='text-3xl text-sky-400 font-bold'>
                {weather.temperature_2m}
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
              <p className='text-3xl text-emerald-400 font-bold'>
                {aqi.us_aqi}</p>
              <p className='text-xs text-slate-400'>
                PM2.5: {aqi.pm2_5} µg/m³</p>
            </div>
          </div>
         </div>
              ) : (
          <p className='text-slate-500'>
            {selectedCity ? `No city found for "${selectedCity}"` : `No city searched yet!`}
          </p>
        )}
      </div>
    </div>
  </main>
  
)}

export default App

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sun, CloudRain, Wind, Thermometer, Droplets, Info, Sparkles } from 'lucide-react';
import { LOCATIONS } from '../constants';

const LOCATION_COORDS: Record<string, { lat: number, lon: number }> = {
  'ቂርቆስ (Kirkos)': { lat: 9.0105, lon: 38.7612 },
  'ቢሾፍቱ (Bishoftu)': { lat: 8.7500, lon: 38.9833 },
  'አዳማ (Adama)': { lat: 8.5500, lon: 39.2667 },
  'ባህር ዳር (Bahir Dar)': { lat: 11.6000, lon: 37.3833 },
  'ጎንደር (Gondar)': { lat: 12.6000, lon: 37.4667 },
  'ሀዋሳ (Hawassa)': { lat: 7.0500, lon: 38.4667 },
  'ድሬ ዳዋ (Dire Dawa)': { lat: 9.5833, lon: 41.8667 },
  'ጂማ (Jimma)': { lat: 7.6667, lon: 36.8333 },
  'መቀሌ (Mekelle)': { lat: 13.4833, lon: 39.4667 },
  'ደሴ (Dessie)': { lat: 11.1333, lon: 39.6333 },
  'ወላይታ ሶዶ (Wolaita Sodo)': { lat: 6.8550, lon: 37.7808 },
  'ሻሸመኔ (Shashemene)': { lat: 7.2000, lon: 38.6000 },
  'ቦሌ (Bole)': { lat: 8.9875, lon: 38.7891 },
  'ባሌ ሮቤ (Bale Robe)': { lat: 7.1333, lon: 40.0000 },
  'አርባ ምንጭ (Arba Minch)': { lat: 6.0333, lon: 37.5500 }
};

export default function WeatherView() {
  const [loc, setLoc] = useState(Object.values(LOCATIONS)[0][0]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = async () => {
      setLoading(true);
      try {
        const coords = LOCATION_COORDS[loc] || LOCATION_COORDS['ቂርቆስ (Kirkos)'];
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`);
        const json = await res.json();
        setData(json.daily);
      } catch (err) {
        console.error("Weather error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchWeather();
  }, [loc]);

  const getRecommendations = () => {
    if (!data) return [];
    const prob = data.precipitation_probability_max[0];
    const tempMax = data.temperature_2m_max[0];
    const precip = data.precipitation_sum[0];
    
    const recs = [];

    // Weather primary advice
    if (prob > 50) {
      recs.push({
        title: 'የአየር ሁኔታ (Weather Alerts)',
        text: 'ከፍተኛ ዝናብ ይጠበቃል። ማዳበሪያ አይጠቀሙ፤ በዝናብ ሊታጠብ ይችላል። ድሮን መጠቀም አይመከርም።',
        type: 'danger',
        category: 'አጠቃላይ'
      });
    } else if (tempMax > 30) {
      recs.push({
        title: 'ሙቀት (Heat Alert)',
        text: 'ከፍተኛ ሙቀት ስላለ ሰብሉ እንዳይደርቅ መስኖ ይጠቀሙ። በጠዋት ወይም በማታ ያጠጡ።',
        type: 'warning',
        category: 'መስኖ'
      });
    } else {
      recs.push({
        title: 'ጥሩ ጊዜ (Optimal Conditions)',
        text: 'ለስራ ምቹ የአየር ሁኔታ ነው። ማዳበሪያ ለመጠቀም እና ለመዝራት ተመራጭ ጊዜ ነው።',
        type: 'success',
        category: 'አጠቃላይ'
      });
    }

    // Fertilizer & Soil Specifics
    if (precip === 0 && prob < 10) {
      recs.push({
        title: 'ማዳበሪያ አጠቃቀም (Fertilizer)',
        text: 'ማዳበሪያ ከተጠቀሙ በኋላ መጠነኛ ውሃ ማጠጣት ያስፈልጋል። ዩሪያ (Urea) ለመጠቀም እርጥበት ይፈትሹ።',
        type: 'info',
        category: 'ማዳበሪያ'
      });
    } else {
      recs.push({
        title: 'የአፈር ጥበቃ (Soil Health)',
        text: 'ከዝናብ በኋላ አፈሩ እንዳይጠቅጥቅ መጠነኛ ኩትኳቶ ቢያደርጉ ይመከራል።',
        type: 'info',
        category: 'አፈር'
      });
    }

    // Pests & Disease
    if (data.temperature_2m_min[0] > 15 && prob > 30) {
      recs.push({
        title: 'ተባይ መከላከያ (Pest Control)',
        text: 'ሞቃታማ እና እርጥበት አዘል አየር ለተባይ መራባት ምቹ ነው። ሰብልዎን በቅርበት ይከታተሉ።',
        type: 'warning',
        category: 'ጥበቃ'
      });
    }

    // General best practices
    recs.push({
      title: 'የምርት ጥራት (Quality Tip)',
      text: 'ሰብሉ በሚደርስበት ወቅት በቂ ፀሐይ ማግኘቱን ያረጋግጡ። መሰብሰቢያ ቦታዎን አስቀድመው ያዘጋጁ።',
      type: 'info',
      category: 'ምርት'
    });

    return recs;
  };

  const getRainConclusion = (prob: number) => {
    if (prob > 70) return "በከፍተኛ ሁኔታ ዝናብ ይጠበቃል (Very likely to rain)";
    if (prob > 40) return "ዝናብ ሊዘንብ ይችላል (Likely to rain)";
    if (prob > 10) return "መጠነኛ የዝናብ እድል አለ (Slight chance of rain)";
    return "ዝናብ አይጠበቅም (Unlikely to rain)";
  };

  const recommendations = getRecommendations();

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div className="flex items-center space-x-3">
          <Sun className="text-orange-600" size={32} />
          <h1 className="text-3xl font-bold">የአየር ሁኔታ (Weather)</h1>
        </div>
        <select 
          className="px-6 py-3 rounded-xl border border-gray-200 bg-white shadow-sm font-bold"
          value={loc}
          onChange={(e) => setLoc(e.target.value)}
        >
          {Object.entries(LOCATIONS).map(([region, cities]) => (
            <optgroup key={region} label={region}>
              {cities.map(l => <option key={l} value={l}>{l}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center bg-white rounded-3xl border border-slate-100 italic text-slate-400">
           መረጃ በመጫን ላይ...
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-orange-500">
                  <Thermometer size={20} />
                </div>
                <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest">ከፍተኛ ሙቀት</span>
              </div>
              <div className="bg-slate-50/50 rounded-2xl p-4">
                <div className="text-2xl font-black text-slate-800">{data.temperature_2m_max[0]}°C</div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                  <CloudRain size={20} />
                </div>
                <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest">የዝናብ መጠን</span>
              </div>
              <div className="bg-blue-50/50 rounded-2xl p-4">
                <div className="text-2xl font-black text-blue-600">{data.precipitation_sum[0]}mm</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white">
                  <Droplets size={20} />
                </div>
                <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest">የዝናብ እድል</span>
              </div>
              <div className="bg-blue-600 rounded-2xl p-4 flex items-center justify-between text-white shadow-lg shadow-blue-100">
                <div className="text-2xl font-black">{data.precipitation_probability_max[0]}%</div>
                <div className="text-[9px] font-bold text-blue-50 text-right leading-tight max-w-[100px]">
                  {getRainConclusion(data.precipitation_probability_max[0])}
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-3">
                <Info className="text-blue-600" size={18} />
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">የእርሻ ምክሮች (Agricultural Recommendations)</h3>
              </div>
            </div>
            
            <div className="flex overflow-x-auto pb-4 gap-4 no-scrollbar">
              {recommendations.map((r, i) => (
                <div key={i} className={`min-w-[280px] w-[280px] p-6 rounded-[1.5rem] border transition-all hover:shadow-md flex flex-col gap-3 ${
                  r.type === 'danger' ? 'bg-red-50/30 border-red-100' :
                  r.type === 'warning' ? 'bg-orange-50/30 border-orange-100' :
                  r.type === 'success' ? 'bg-green-50/30 border-green-100' :
                  'bg-white border-slate-100'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                      r.type === 'danger' ? 'bg-red-100 text-red-600' :
                      r.type === 'warning' ? 'bg-orange-100 text-orange-600' :
                      r.type === 'success' ? 'bg-green-100 text-green-600' :
                      'bg-blue-50 text-blue-600'
                    }`}>
                      {r.category}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 text-sm mb-1.5 line-clamp-1">{r.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium line-clamp-3">{r.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
             <h3 className="font-bold mb-6 italic">የ7 ቀን ትንበያ (7-Day Forecast)</h3>
             <div className="flex overflow-x-auto pb-4 space-x-6 scrollbar-hide">
               {data.time.map((time: string, i: number) => (
                 <div key={time} className="flex-shrink-0 w-24 text-center">
                    <div className="text-xs text-gray-400 mb-2">{new Date(time).toLocaleDateString('am-ET', { weekday: 'short' })}</div>
                    <div className="text-lg font-bold mb-1">{data.temperature_2m_max[i]}°</div>
                    <div className="text-xs text-blue-500">{data.precipitation_probability_max[i]}%</div>
                 </div>
               ))}
             </div>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center text-red-500 bg-white rounded-3xl border border-red-50">
          መረጃ ማግኘት አልተቻለም። እባክዎ እንደገና ይሞክሩ።
        </div>
      )}
    </div>
  );
}

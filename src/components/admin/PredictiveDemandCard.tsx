'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, AlertTriangle, Clock, Users, Zap, RefreshCw } from 'lucide-react';

interface ForecastItem {
  name: string;
  predictedOrders: number;
  reason: string;
}

interface ForecastData {
  predictedPeakHour: string;
  expectedGuestTraffic: string;
  forecastedTopDishes: ForecastItem[];
  ingredientRestockAlerts: string[];
  operationalCostSavingsTip: string;
}

export default function PredictiveDemandCard() {
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchForecast = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/predictive-forecast', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setForecast(data);
      }
    } catch (e) {
      console.error('Error loading AI forecast:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, []);

  return (
    <div
      className="w-full rounded-3xl p-6 text-white overflow-hidden shadow-2xl relative border border-primary/30"
      style={{
        background: 'linear-gradient(135deg, rgba(18, 21, 28, 0.9), rgba(11, 13, 18, 0.95))',
      }}
    >
      {/* Ambient background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[90px] pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
            <Sparkles size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold font-syne text-white tracking-tight">
              AI Predictive Demand Forecast
            </h3>
            <p className="text-xs text-white/50 font-sans">
              Google Gemini powered shift analysis & inventory optimization
            </p>
          </div>
        </div>

        <button
          onClick={fetchForecast}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Analyzing...' : 'Refresh AI'}</span>
        </button>
      </div>

      {loading && !forecast ? (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-xs font-mono text-white/60">Analyzing sales history & generating shift forecast...</p>
        </div>
      ) : forecast ? (
        <div className="space-y-5">
          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                <Clock size={16} />
              </div>
              <div>
                <p className="text-[10px] text-white/50 font-bold uppercase tracking-wider font-syne">Predicted Peak Rush</p>
                <p className="text-sm font-bold font-mono text-white">{forecast.predictedPeakHour}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                <Users size={16} />
              </div>
              <div>
                <p className="text-[10px] text-white/50 font-bold uppercase tracking-wider font-syne">Expected Traffic</p>
                <p className="text-sm font-bold font-mono text-white">{forecast.expectedGuestTraffic}</p>
              </div>
            </div>
          </div>

          {/* Top Forecasted Dishes */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold font-syne text-white/80 uppercase tracking-wider mb-2.5">
              <TrendingUp size={14} className="text-primary" /> Forecasted Top Demand Dishes
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {forecast.forecastedTopDishes?.map((dish, i) => (
                <div key={i} className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-primary/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-sans text-white truncate max-w-[70%]">{dish.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold font-mono">
                      ~{dish.predictedOrders} orders
                    </span>
                  </div>
                  <p className="text-[10px] text-white/50 font-sans mt-1 line-clamp-1">{dish.reason}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Restock Alerts & Cost Savings Tip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-white/10">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold font-syne text-amber-400 uppercase tracking-wider mb-1.5">
                <AlertTriangle size={13} /> Recommended Pre-Restock
              </div>
              <ul className="space-y-1">
                {forecast.ingredientRestockAlerts?.map((item, idx) => (
                  <li key={idx} className="text-xs text-white/70 font-sans flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold font-syne text-emerald-400 uppercase tracking-wider mb-1.5">
                <Zap size={13} /> Kitchen Efficiency Strategy
              </div>
              <p className="text-xs text-white/70 font-sans leading-relaxed">
                {forecast.operationalCostSavingsTip}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

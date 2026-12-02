import React, { useState, useEffect } from 'react';
import { 
  UtensilsCrossed, 
  Calendar, 
  Check, 
  RotateCcw, 
  Save, 
  Sparkles, 
  Clock, 
  Info,
  Coins,
  CheckCircle2,
  ChefHat
} from 'lucide-react';
import { fetchMenu, updateMenu, defaultMenu } from '../api';

export default function MenuSettings({ onMenuChange, settings }) {
  const [menu, setMenu] = useState(defaultMenu);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const currency = settings?.currencySymbol || "Rs. ";

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadMenuData = async () => {
    try {
      setLoading(true);
      const res = await fetchMenu();
      if (res.success && res.data) {
        setMenu(res.data);
      }
    } catch (err) {
      console.error("Failed to load menu:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenuData();
  }, []);

  const handleBreakfastChange = (val) => {
    const num = Math.max(0, Number(val) || 0);
    setMenu(prev => ({ ...prev, breakfastRate: num }));
  };

  const handleLunchChange = (val) => {
    const num = Math.max(0, Number(val) || 0);
    setMenu(prev => ({ ...prev, lunchRate: num }));
  };

  const handleDishChange = (dayIndex, field, val) => {
    setMenu(prev => {
      const schedule = [...(prev.dinnerSchedule || defaultMenu.dinnerSchedule)];
      const idx = schedule.findIndex(s => s.dayIndex === dayIndex);
      if (idx >= 0) {
        schedule[idx] = {
          ...schedule[idx],
          [field]: field === 'price' ? Math.max(0, Number(val) || 0) : val
        };
      }
      return { ...prev, dinnerSchedule: schedule };
    });
  };

  const handleSaveMenu = async () => {
    try {
      setSaving(true);
      const res = await updateMenu(menu);
      if (res.success) {
        showToast("Menu prices and schedule saved successfully!");
        if (onMenuChange) onMenuChange(menu);
      }
    } catch (err) {
      alert("Failed to save menu: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (window.confirm("Reset all meal rates and dinner dishes to default prices (Corma Rs. 110, Sabzi Rs. 100, Lobia Rs. 100, Biryani Rs. 150, Aloo Ghost Rs. 150, Daal Mash Rs. 100, Afghani Rs. 150, Breakfast/Lunch Rs. 200)?")) {
      try {
        setSaving(true);
        const res = await updateMenu(defaultMenu);
        if (res.success) {
          setMenu(defaultMenu);
          showToast("Menu restored to default settings!");
          if (onMenuChange) onMenuChange(defaultMenu);
        }
      } catch (err) {
        alert("Failed to reset menu: " + err.message);
      } finally {
        setSaving(false);
      }
    }
  };

  // Determine current day of week to highlight today
  const todayDayIndex = new Date().getDay(); // 0 is Sunday, 1 is Monday...

  const scheduleList = menu.dinnerSchedule || defaultMenu.dinnerSchedule;
  const currentTodayDish = scheduleList.find(s => s.dayIndex === todayDayIndex) || scheduleList[0];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Mess Menu & Meal Pricing</h2>
              <p className="text-xs text-slate-500">
                Customize Breakfast, Lunch and 7-day Dinner rates. Changes automatically reflect in attendance & refund calculations.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleResetDefaults}
            disabled={saving}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer border border-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Restore Defaults</span>
          </button>

          <button
            onClick={handleSaveMenu}
            disabled={saving}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save All Changes"}</span>
          </button>
        </div>
      </div>

      {/* Section 1: Breakfast & Lunch (Same rate across 7 days) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span>Standard Fixed Meals (All 7 Days)</span>
              <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                Fixed 7 Days Same Rate
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Breakfast and Lunch operate at a standard daily rate every day of the week.
            </p>
          </div>
          <div className="text-right hidden sm:block">
            <span className="text-xs text-slate-400 font-medium">Combined Daytime:</span>
            <span className="text-sm font-bold text-slate-700 ml-1.5">
              {currency}{((menu.breakfastRate || 200) + (menu.lunchRate || 200)).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Breakfast Card */}
          <div className="bg-amber-50/40 border border-amber-200/80 rounded-2xl p-5 hover:border-amber-300 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🍳</span>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Breakfast Rate</h4>
                  <span className="text-[11px] text-amber-700 font-medium">Every morning (Mon - Sun)</span>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                Daily Rate
              </span>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Rate per Member ({currency})
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 text-sm font-bold">
                  {currency}
                </span>
                <input
                  type="number"
                  min="0"
                  value={menu.breakfastRate ?? 200}
                  onChange={(e) => handleBreakfastChange(e.target.value)}
                  className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 font-bold text-base focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-xs"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                If student is absent for breakfast, {currency}{menu.breakfastRate ?? 200} is credited to refund balance.
              </p>
            </div>
          </div>

          {/* Lunch Card */}
          <div className="bg-orange-50/40 border border-orange-200/80 rounded-2xl p-5 hover:border-orange-300 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🍲</span>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Lunch Rate</h4>
                  <span className="text-[11px] text-orange-700 font-medium">Every afternoon (Mon - Sun)</span>
                </div>
              </div>
              <span className="text-xs font-bold text-orange-800 bg-orange-100 px-2.5 py-1 rounded-lg">
                Daily Rate
              </span>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Rate per Member ({currency})
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 text-sm font-bold">
                  {currency}
                </span>
                <input
                  type="number"
                  min="0"
                  value={menu.lunchRate ?? 200}
                  onChange={(e) => handleLunchChange(e.target.value)}
                  className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 font-bold text-base focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 shadow-xs"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                If student is absent for lunch, {currency}{menu.lunchRate ?? 200} is credited to refund balance.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: 7-Day Dinner Menu & Schedule */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span>7-Day Dinner Menu Schedule</span>
              <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                Custom Daily Dishes
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Each evening features a specific scheduled dish. Edit the dish name or pricing below.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>Today's Dinner: <strong className="text-slate-900">{currentTodayDish?.dish}</strong> ({currency}{currentTodayDish?.price})</span>
          </div>
        </div>

        {/* 7 Days Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scheduleList.map((item) => {
            const isToday = item.dayIndex === todayDayIndex;
            const dayFullCost = (menu.breakfastRate || 200) + (menu.lunchRate || 200) + (Number(item.price) || 0);

            return (
              <div 
                key={item.dayIndex}
                className={`rounded-2xl p-4 border transition-all relative ${
                  isToday 
                    ? 'bg-blue-50/40 border-blue-300 ring-2 ring-blue-500/20 shadow-xs' 
                    : 'bg-slate-50/60 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🍛</span>
                    <span className="font-bold text-sm text-slate-900">{item.dayName}</span>
                  </div>
                  {isToday ? (
                    <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full shadow-xs animate-pulse">
                      Today's Dinner
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      Evening
                    </span>
                  )}
                </div>

                {/* Dish Name Input */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Dinner Dish Name
                    </label>
                    <input
                      type="text"
                      value={item.dish}
                      onChange={(e) => handleDishChange(item.dayIndex, 'dish', e.target.value)}
                      placeholder="e.g. Biryani"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                    />
                  </div>

                  {/* Price Input */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Dinner Price ({currency})
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs font-bold">
                        {currency}
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={item.price}
                        onChange={(e) => handleDishChange(item.dayIndex, 'price', e.target.value)}
                        className="w-full pl-11 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                      />
                    </div>
                  </div>

                  {/* Full Day Total Badge */}
                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
                    <span>Full Day Total:</span>
                    <span className="font-bold text-slate-800">
                      {currency}{dayFullCost.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex items-start gap-3.5">
        <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="text-xs text-slate-600 space-y-1">
          <p className="font-bold text-slate-800">
            How Attendance and Absent Refunds Work with this Menu:
          </p>
          <p>
            &bull; When a member is marked <strong>Present</strong>, you can open the meals dropdown to tick/untick Breakfast, Lunch, and Dinner.
          </p>
          <p>
            &bull; If any meal is unticked, the exact price of that skipped meal is automatically credited as an <strong>Absent Refund</strong> for that student.
          </p>
          <p>
            &bull; When marked <strong>Absent</strong> for the whole day, the entire day's amount (Breakfast + Lunch + Today's Dinner) is credited as a refund.
          </p>
        </div>
      </div>
    </div>
  );
}

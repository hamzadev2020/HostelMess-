import React, { useState, useEffect } from 'react';
import { 
  CalendarCheck, 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  X, 
  Users, 
  Coins, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  ChevronDown,
  ChevronUp,
  UtensilsCrossed,
  Sparkles
} from 'lucide-react';
import { 
  fetchAttendance, 
  markAttendance, 
  bulkMarkAttendance, 
  fetchMenu, 
  getDayRates,
  defaultMenu 
} from '../api';

export default function DailyAttendance({ onAttendanceChange, settings, onNavigateToMenu }) {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [records, setRecords] = useState([]);
  const [menu, setMenu] = useState(defaultMenu);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [batchSaving, setBatchSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [expandedMembers, setExpandedMembers] = useState({});

  const currency = settings?.currencySymbol || "Rs. ";

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async (date) => {
    try {
      setLoading(true);
      const [attRes, menuRes] = await Promise.all([
        fetchAttendance(date),
        fetchMenu()
      ]);

      if (menuRes.success && menuRes.data) {
        setMenu(menuRes.data);
      }
      if (attRes.success) {
        setRecords(attRes.data.records || []);
      }
    } catch (err) {
      console.error("Failed to load attendance:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedDate);
  }, [selectedDate]);

  // Current day's rates based on selected date & menu
  const dayRates = getDayRates(selectedDate, menu);

  // Date navigation helpers
  const handleDateChange = (daysDelta) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + daysDelta);
    setSelectedDate(current.toISOString().slice(0, 10));
  };

  const handleSetToday = () => {
    setSelectedDate(new Date().toISOString().slice(0, 10));
  };

  // Toggle meal options dropdown accordion for a member
  const toggleDropdown = (memberId) => {
    setExpandedMembers(prev => ({
      ...prev,
      [memberId]: !prev[memberId]
    }));
  };

  // Mark status: Present or Absent
  const handleMarkStatus = async (member, newStatus) => {
    try {
      setSavingId(member.memberId);

      let targetMeals = member.meals;

      if (newStatus === 'present') {
        // If clicking Present, open dropdown and default all 3 meals to true if not already set
        setExpandedMembers(prev => ({ ...prev, [member.memberId]: true }));
        if (member.status === 'absent' || member.status === 'unmarked' || !member.meals) {
          targetMeals = {
            breakfast: true,
            lunch: true,
            dinner: true,
            dinnerDish: dayRates.dinnerDish,
            dinnerPrice: dayRates.dinnerPrice
          };
        }
      } else if (newStatus === 'absent') {
        // If clicking Absent, collapse dropdown and uncheck all meals
        setExpandedMembers(prev => ({ ...prev, [member.memberId]: false }));
        targetMeals = {
          breakfast: false,
          lunch: false,
          dinner: false,
          dinnerDish: dayRates.dinnerDish,
          dinnerPrice: dayRates.dinnerPrice
        };
      }

      const res = await markAttendance(member.memberId, selectedDate, newStatus, targetMeals);
      if (res.success) {
        setRecords(prev => prev.map(r => {
          if (r.memberId === member.memberId) {
            return {
              ...r,
              status: res.data.status,
              meals: res.data.meals,
              refundAmount: res.data.refundAmount,
              consumedAmount: res.data.consumedAmount,
              dailyRate: res.data.fullDayTotal
            };
          }
          return r;
        }));
        showToast(res.message);
        if (onAttendanceChange) onAttendanceChange();
      }
    } catch (err) {
      alert("Error marking attendance: " + err.message);
    } finally {
      setSavingId(null);
    }
  };

  // Handle individual meal toggle (Breakfast, Lunch, Dinner)
  const handleToggleMeal = async (member, mealKey) => {
    const currentMeals = member.meals || {
      breakfast: true,
      lunch: true,
      dinner: true,
      dinnerDish: dayRates.dinnerDish,
      dinnerPrice: dayRates.dinnerPrice
    };

    const updatedMeals = {
      ...currentMeals,
      [mealKey]: !currentMeals[mealKey]
    };

    // Determine target status
    const anyChecked = updatedMeals.breakfast || updatedMeals.lunch || updatedMeals.dinner;
    const targetStatus = anyChecked ? 'present' : 'absent';

    try {
      setSavingId(member.memberId);
      const res = await markAttendance(member.memberId, selectedDate, targetStatus, updatedMeals);
      if (res.success) {
        setRecords(prev => prev.map(r => {
          if (r.memberId === member.memberId) {
            return {
              ...r,
              status: res.data.status,
              meals: res.data.meals,
              refundAmount: res.data.refundAmount,
              consumedAmount: res.data.consumedAmount,
              dailyRate: res.data.fullDayTotal
            };
          }
          return r;
        }));
        if (onAttendanceChange) onAttendanceChange();
      }
    } catch (err) {
      alert("Error updating meals: " + err.message);
    } finally {
      setSavingId(null);
    }
  };

  // Handle changing dinner dish for this member on this date
  const handleChangeDinnerDish = async (member, dishName, dishPrice) => {
    const currentMeals = member.meals || {
      breakfast: true,
      lunch: true,
      dinner: true,
      dinnerDish: dayRates.dinnerDish,
      dinnerPrice: dayRates.dinnerPrice
    };

    const updatedMeals = {
      ...currentMeals,
      dinnerDish: dishName,
      dinnerPrice: Number(dishPrice) || dayRates.dinnerPrice
    };

    try {
      setSavingId(member.memberId);
      const res = await markAttendance(member.memberId, selectedDate, member.status || 'present', updatedMeals);
      if (res.success) {
        setRecords(prev => prev.map(r => {
          if (r.memberId === member.memberId) {
            return {
              ...r,
              status: res.data.status,
              meals: res.data.meals,
              refundAmount: res.data.refundAmount,
              consumedAmount: res.data.consumedAmount,
              dailyRate: res.data.fullDayTotal
            };
          }
          return r;
        }));
        if (onAttendanceChange) onAttendanceChange();
      }
    } catch (err) {
      alert("Error changing dinner dish: " + err.message);
    } finally {
      setSavingId(null);
    }
  };

  // Bulk action: Mark All Present or Mark All Absent
  const handleBulkAction = async (status) => {
    const activeList = records.filter(r => r.isMemberActive);
    if (activeList.length === 0) return;

    const actionText = status === 'present' ? 'PRESENT (All 3 Meals)' : 'ABSENT (Full Day)';
    if (!window.confirm(`Mark all ${activeList.length} active members as ${actionText} for ${selectedDate}?`)) {
      return;
    }

    try {
      setBatchSaving(true);
      const bulkPayload = activeList.map(r => ({
        memberId: r.memberId,
        status: status,
        meals: {
          breakfast: status === 'present',
          lunch: status === 'present',
          dinner: status === 'present',
          dinnerDish: dayRates.dinnerDish,
          dinnerPrice: dayRates.dinnerPrice
        }
      }));

      const res = await bulkMarkAttendance(selectedDate, bulkPayload);
      if (res.success) {
        await loadData(selectedDate);
        showToast(`All active members marked as ${actionText} for ${selectedDate}`);
        if (onAttendanceChange) onAttendanceChange();
      }
    } catch (err) {
      alert("Bulk update failed: " + err.message);
    } finally {
      setBatchSaving(false);
    }
  };

  // Active records only for main calculation
  const activeRecords = records.filter(r => r.isMemberActive);
  const presentCount = activeRecords.filter(r => r.status === 'present' || r.status === 'partial').length;
  const absentCount = activeRecords.filter(r => r.status === 'absent').length;
  const unmarkedCount = activeRecords.filter(r => r.status === 'unmarked').length;

  // Real-time daily refund calculation
  const totalDailyRefund = activeRecords.reduce((sum, r) => sum + (Number(r.refundAmount) || 0), 0);

  const isToday = selectedDate === new Date().toISOString().slice(0, 10);

  // List of all dishes for dropdown selector
  const availableDishes = menu.dinnerSchedule || defaultMenu.dinnerSchedule;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Date Header & Quick Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Date Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
            <button
              onClick={() => handleDateChange(-1)}
              title="Previous Day"
              className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-sm text-slate-800 px-2 focus:outline-none cursor-pointer"
            />
            <button
              onClick={() => handleDateChange(1)}
              title="Next Day"
              className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {!isToday && (
            <button
              onClick={handleSetToday}
              className="px-3 py-2 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl border border-blue-200 transition-colors cursor-pointer"
            >
              Jump to Today
            </button>
          )}
        </div>

        {/* Quick Batch Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => handleBulkAction('present')}
            disabled={batchSaving || activeRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Mark All Present</span>
          </button>

          <button
            onClick={() => handleBulkAction('absent')}
            disabled={batchSaving || activeRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
            <span>Mark All Absent</span>
          </button>
        </div>
      </div>

      {/* Real-time Summary Cards for Selected Date */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Present */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <Check className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-600 leading-none">
              {presentCount}
            </div>
            <span className="text-xs text-slate-500 font-medium mt-0.5 block">
              Present Today
            </span>
          </div>
        </div>

        {/* Absent */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
            <X className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-rose-600 leading-none">
              {absentCount}
            </div>
            <span className="text-xs text-slate-500 font-medium mt-0.5 block">
              Absent Today
            </span>
          </div>
        </div>

        {/* Unmarked */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-amber-600 leading-none">
              {unmarkedCount}
            </div>
            <span className="text-xs text-slate-500 font-medium mt-0.5 block">
              Pending / Unmarked
            </span>
          </div>
        </div>

        {/* Daily Refund Calculated */}
        <div className="bg-white p-4 rounded-xl border border-blue-200 bg-blue-50/30 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-blue-700 leading-none">
              {currency}{totalDailyRefund.toLocaleString()}
            </div>
            <span className="text-xs text-blue-900 font-medium mt-0.5 block">
              Today's Absent Refund
            </span>
          </div>
        </div>
      </div>

      {/* Today's Scheduled Menu Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-4 md:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white shrink-0">
            <UtensilsCrossed className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm text-white">
                Menu for {dayRates.dinnerDayName} ({selectedDate})
              </h4>
              <span className="text-[10px] bg-blue-500/30 text-blue-200 px-2 py-0.5 rounded-full border border-blue-400/30 font-semibold">
                Full Day: {currency}{dayRates.fullDayTotal}
              </span>
            </div>
            <p className="text-xs text-blue-200/90 mt-0.5">
              Click Present to open the meal options dropdown and tick meals (Breakfast, Lunch, Dinner).
            </p>
          </div>
        </div>

        {/* 3 Meals Badges */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <div className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-1.5">
            <span>🍳 Breakfast:</span>
            <strong className="text-emerald-300">{currency}{dayRates.breakfastRate}</strong>
          </div>
          <div className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-1.5">
            <span>🍲 Lunch:</span>
            <strong className="text-emerald-300">{currency}{dayRates.lunchRate}</strong>
          </div>
          <div className="bg-amber-400/20 px-3 py-1.5 rounded-xl border border-amber-300/30 flex items-center gap-1.5">
            <span>🍛 Dinner:</span>
            <strong className="text-amber-200 font-bold">{dayRates.dinnerDish} ({currency}{dayRates.dinnerPrice})</strong>
          </div>
        </div>
      </div>

      {/* Attendance Sheet */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              Attendance Roster for {selectedDate}
            </h3>
            <p className="text-xs text-slate-500">
              When student is Present, dropdown opens to tick which meals were consumed. Clicking Absent shows refund immediately.
            </p>
          </div>
          {loading && (
            <div className="flex items-center gap-2 text-xs text-blue-600">
              <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <span>Updating...</span>
            </div>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {records.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="font-medium text-slate-600">No members registered yet</p>
              <p className="text-xs text-slate-400 mt-1">Add members from Member Management to start marking attendance.</p>
            </div>
          ) : (
            records.map((member) => {
              const isPresent = member.status === 'present';
              const isAbsent = member.status === 'absent';
              const isPartial = member.status === 'partial';
              const isUnmarked = !member.status || member.status === 'unmarked';
              const isSavingThis = savingId === member.memberId;
              const isExpanded = !!expandedMembers[member.memberId];

              const meals = member.meals || {
                breakfast: true,
                lunch: true,
                dinner: true,
                dinnerDish: dayRates.dinnerDish,
                dinnerPrice: dayRates.dinnerPrice
              };

              const currentDinnerDish = meals.dinnerDish || dayRates.dinnerDish;
              const currentDinnerPrice = meals.dinnerPrice !== undefined ? meals.dinnerPrice : dayRates.dinnerPrice;

              return (
                <div 
                  key={member.memberId}
                  className={`transition-colors ${
                    !member.isMemberActive ? 'opacity-50 bg-slate-50/50' : ''
                  } ${isExpanded ? 'bg-slate-50/60' : 'hover:bg-slate-50/40'}`}
                >
                  {/* Main Student Row */}
                  <div className="p-4 md:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Student Info (NO ROOM COLUMN/BADGE as requested) */}
                    <div className="flex items-center gap-3.5">
                      <div className={`w-10 h-10 rounded-full font-bold flex items-center justify-center text-xs shrink-0 ${
                        isPresent ? 'bg-emerald-100 text-emerald-800' :
                        isPartial ? 'bg-amber-100 text-amber-800' :
                        isAbsent ? 'bg-rose-100 text-rose-800' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {member.name}
                          </span>
                          {!member.isMemberActive && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-600">
                              Inactive
                            </span>
                          )}
                        </div>

                        {/* Status Description & Refund Display */}
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                          {isAbsent && (
                            <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 font-bold flex items-center gap-1">
                              <X className="w-3.5 h-3.5 text-rose-600" />
                              <span>Absent &bull; +{currency}{member.refundAmount || dayRates.fullDayTotal} Refund Credited</span>
                            </span>
                          )}

                          {isPartial && (
                            <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 font-bold flex items-center gap-1">
                              <span>Partial Meals &bull; +{currency}{member.refundAmount} Skipped Refund Credited</span>
                            </span>
                          )}

                          {isPresent && (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-semibold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>All 3 Meals Consumed ({currency}{member.consumedAmount || dayRates.fullDayTotal}) &bull; Refund: {currency}0</span>
                            </span>
                          )}

                          {isUnmarked && (
                            <span className="text-slate-500 font-medium">
                              Unmarked &bull; Full Rate: {currency}{dayRates.fullDayTotal}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Present / Absent & Dropdown Trigger */}
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {/* Present Button - Opens meals dropdown */}
                      <button
                        onClick={() => handleMarkStatus(member, 'present')}
                        disabled={isSavingThis || !member.isMemberActive}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isPresent || isPartial
                            ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-600 ring-offset-1'
                            : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        <span>Present</span>
                      </button>

                      {/* Absent Button - Directly marks absent & shows refund */}
                      <button
                        onClick={() => handleMarkStatus(member, 'absent')}
                        disabled={isSavingThis || !member.isMemberActive}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isAbsent
                            ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-600 ring-offset-1'
                            : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                        }`}
                      >
                        <X className="w-4 h-4" />
                        <span>Absent</span>
                      </button>

                      {/* Dropdown Toggle for Meals */}
                      <button
                        onClick={() => toggleDropdown(member.memberId)}
                        disabled={!member.isMemberActive}
                        title="Toggle Meal Options"
                        className={`p-2 rounded-xl border transition-colors cursor-pointer text-xs font-medium flex items-center gap-1 ${
                          isExpanded
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <span className="text-[11px] font-semibold hidden md:inline">Meals</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Dropdown Section: Checkboxes for Breakfast, Lunch, Dinner */}
                  {isExpanded && (
                    <div className="px-4 md:px-6 pb-4 pt-1">
                      <div className="bg-white rounded-2xl border border-blue-200 p-4 shadow-sm space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-2.5 gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              Tick Meals Consumed by {member.name}:
                            </span>
                            <span className="text-[11px] text-slate-400">
                              (Unticking any meal credits its price as a refund)
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Quick Select All */}
                            <button
                              onClick={() => handleMarkStatus(member, 'present')}
                              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                            >
                              Tick All 3
                            </button>
                            <button
                              onClick={() => toggleDropdown(member.memberId)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                        </div>

                        {/* 3 Meal Checkbox Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {/* Breakfast Checkbox */}
                          <div 
                            onClick={() => handleToggleMeal(member, 'breakfast')}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                              meals.breakfast
                                ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-500/20'
                                : 'bg-rose-50/50 border-rose-200 hover:bg-rose-50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={!!meals.breakfast}
                                onChange={() => {}} // handled by parent onClick
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <div>
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <span>🍳 Breakfast</span>
                                </div>
                                <span className="text-[11px] text-slate-500">
                                  Rate: {currency}{dayRates.breakfastRate}
                                </span>
                              </div>
                            </div>

                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              meals.breakfast
                                ? 'bg-emerald-200/70 text-emerald-800'
                                : 'bg-rose-100 text-rose-700'
                            }`}>
                              {meals.breakfast ? "Eaten" : `+${currency}${dayRates.breakfastRate} Refund`}
                            </span>
                          </div>

                          {/* Lunch Checkbox */}
                          <div 
                            onClick={() => handleToggleMeal(member, 'lunch')}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                              meals.lunch
                                ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-500/20'
                                : 'bg-rose-50/50 border-rose-200 hover:bg-rose-50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={!!meals.lunch}
                                onChange={() => {}}
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <div>
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <span>🍲 Lunch</span>
                                </div>
                                <span className="text-[11px] text-slate-500">
                                  Rate: {currency}{dayRates.lunchRate}
                                </span>
                              </div>
                            </div>

                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              meals.lunch
                                ? 'bg-emerald-200/70 text-emerald-800'
                                : 'bg-rose-100 text-rose-700'
                            }`}>
                              {meals.lunch ? "Eaten" : `+${currency}${dayRates.lunchRate} Refund`}
                            </span>
                          </div>

                          {/* Dinner Checkbox */}
                          <div 
                            className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                              meals.dinner
                                ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-500/20'
                                : 'bg-rose-50/50 border-rose-200'
                            }`}
                          >
                            <div 
                              onClick={() => handleToggleMeal(member, 'dinner')}
                              className="flex items-center justify-between cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={!!meals.dinner}
                                  onChange={() => {}}
                                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                />
                                <div>
                                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <span>🍛 Dinner</span>
                                  </div>
                                  <span className="text-[11px] text-slate-500 font-medium">
                                    {currentDinnerDish}: {currency}{currentDinnerPrice}
                                  </span>
                                </div>
                              </div>

                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                meals.dinner
                                  ? 'bg-emerald-200/70 text-emerald-800'
                                  : 'bg-rose-100 text-rose-700'
                              }`}>
                                {meals.dinner ? "Eaten" : `+${currency}${currentDinnerPrice} Refund`}
                              </span>
                            </div>

                            {/* Dish Selector for Dinner */}
                            <div className="pt-2 border-t border-slate-200/60 flex items-center gap-1.5 text-[11px]">
                              <span className="text-slate-500 font-semibold shrink-0">Dish:</span>
                              <select
                                value={currentDinnerDish}
                                onChange={(e) => {
                                  const selected = availableDishes.find(d => d.dish === e.target.value);
                                  if (selected) {
                                    handleChangeDinnerDish(member, selected.dish, selected.price);
                                  }
                                }}
                                className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 font-semibold text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-full cursor-pointer"
                              >
                                {availableDishes.map(d => (
                                  <option key={d.dayIndex} value={d.dish}>
                                    {d.dish} ({currency}{d.price}) &bull; {d.dayName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        {/* Live Summary Strip inside dropdown */}
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-3">
                            <span className="text-slate-500">
                              Meals Consumed: <strong className="text-slate-800">{currency}{member.consumedAmount || 0}</strong>
                            </span>
                            <span className="text-slate-400">&bull;</span>
                            <span className="text-slate-500">
                              Absent Refund: <strong className="text-rose-600">+{currency}{member.refundAmount || 0}</strong>
                            </span>
                          </div>

                          {member.refundAmount > 0 ? (
                            <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                              +{currency}{member.refundAmount} automatically credited to {member.name}'s refund balance
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                              Full day charges applied ({currency}{member.consumedAmount})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

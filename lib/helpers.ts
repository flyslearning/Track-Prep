export const SYLLABUS_COLORS = [
  '#6C5CE7', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B',
  '#EF4444', '#00B894', '#6366F1', '#00CEC9', '#F97316',
];

// --- TIME FIX HELPERS ---

// यह फंक्शन ISO स्ट्रिंग के बजाय लोकल YYYY-MM-DD स्ट्रिंग देगा
export function getLocalDayStr(date: Date = new Date()): string {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
}

// ------------------------

export function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  
  // Date Comparison without time to avoid timezone shifts
  if (d.toDateString() === now.toDateString()) return 'Today';
  
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';

  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days < 7 && days > 0) return `${days}d ago`;
  return d.toLocaleDateString('en-In', { month: 'short', day: 'numeric' });
}

export function formatDeadline(dateStr: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0); // Reset for fair comparison
  
  const diff = d.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  
  if (days < 0) return 'Overdue';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days < 7) return `${days} days left`;
  return d.toLocaleDateString('en-In', { month: 'short', day: 'numeric' });
}

// FIX: getTodayStr अब लोकल इंडिया टाइम के हिसाब से डेट देगा
export function getTodayStr(): string {
  return getLocalDayStr();
}

// FIX: getWeekDates अब इंडिया के कैलेंडर के हिसाब से डेट्स बनाएगा
export function getWeekDates(): string[] {
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(getLocalDayStr(d));
  }
  return dates;
}

// FIX: इसमें 'T00:00:00' हटाकर सीधे लोकल डेट ऑब्जेक्ट का उपयोग करें
export function getDayLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-In', { weekday: 'short' }).slice(0, 2);
}

export function getGreeting(): string {
  // यह फोन के लोकल टाइम (IST) के घंटों को देखेगा
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Success is the sum of small efforts, repeated.", author: "Robert Collier" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
  { text: "Education is the passport to the future.", author: "Malcolm X" },
  { text: "Study hard what interests you the most.", author: "Richard Feynman" },
  { text: "The beautiful thing about learning is that no one can take it from you.", author: "B.B. King" },
  { text: "Small daily improvements lead to staggering long-term results.", author: "Unknown" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Learning is not attained by chance, it must be sought for.", author: "Abigail Adams" },
  { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
  { text: "The capacity to learn is a gift. The ability to learn is a skill.", author: "Brian Herbert" },
  { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
];

export function getDailyQuote(): { text: string; author: string } {
  const today = new Date();
  const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
  return QUOTES[dayOfYear % QUOTES.length];
}

// FIX: en-In फॉर्मेट में टाइम दिखाएगा
export function formatSessionTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-In', { hour: 'numeric', minute: '2-digit', hour12: true });
}
export function getCurrentWeekDates(): string[] {

  const dates: string[] = [];

  for (let i = 6; i >= 0; i--) {

    const d = new Date();
    d.setDate(d.getDate() - i);

    dates.push(getLocalDayStr(d));

  }

  return dates;
}
export function getCurrentMonthDates(): string[] {

  const now = new Date();

  const days: string[] = [];

  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  ).getDate();

  for (let i = 1; i <= daysInMonth; i++) {

    const d = new Date(now.getFullYear(), now.getMonth(), i);

    days.push(getLocalDayStr(d));

  }

  return days;
}
export function calculateWeeklyStats(streaks:any[]) {

  const weekSet = new Set(getCurrentWeekDates());

  let minutes = 0;
  let sessions = 0;

  streaks.forEach(s => {
    if (weekSet.has(s.date)) {
      minutes += s.minutesStudied;
      sessions += s.sessionsCompleted;
    }
  });

  return { minutes, sessions };

}
export function calculateMonthlyStats(streaks:any[]) {

  const monthDates = getCurrentMonthDates();

  const monthData = streaks.filter(s => monthDates.includes(s.date));

  const minutes = monthData.reduce((a,b)=>a+b.minutesStudied,0);

  const sessions = monthData.reduce((a,b)=>a+b.sessionsCompleted,0);

  return {
    minutes,
    sessions
  };

}
export function generateHeatmapData(streaks:any[]) {

  const last30Days:string[] = [];

  for(let i=29;i>=0;i--){
    const d = new Date();
    d.setDate(d.getDate()-i);

    const dateStr = getLocalDayStr(d);

    last30Days.push(dateStr);
  }

  return last30Days.map(date=>{

    const day = streaks?.find(s => s.date === date);

    const mins = day?.minutesStudied ?? 0;

    let level = 0;

    if(mins > 0) level = 1;
    if(mins > 30) level = 2;
    if(mins > 90) level = 3;
    if(mins > 180) level = 4;

    return {
      date,
      mins,
      level,
      count: day?.sessionsCompleted ?? 0
    };

  });

}
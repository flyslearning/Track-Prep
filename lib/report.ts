import { Storage } from "./storage";

export async function generateReport() {

const streaks = await Storage.getStreaks()

const today = new Date().toISOString().split("T")[0]

const todayData = streaks.find(s => s.date === today)

const minutes = todayData?.minutesStudied || 0
const sessions = todayData?.sessionsCompleted || 0
const cards = todayData?.cardsReviewed || 0

return `📊 My Study Report

⏱ Study Time: ${minutes} minutes
📚 Sessions: ${sessions}
🃏 Cards Reviewed: ${cards}

TrackPrep App 🚀
`
}
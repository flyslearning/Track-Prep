import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Alert } from "react-native";

export const exportHeatmapPDF = async (heatmapData: any[], formatMinutes: (mins: number) => string) => {
  try {
    // --- Data Analytics ---
    const totalMins = heatmapData.reduce((acc, day) => acc + day.mins, 0);
    const totalSessions = heatmapData.reduce((acc, day) => acc + day.count, 0);
    const avgMins = heatmapData.length > 0 ? Math.round(totalMins / heatmapData.length) : 0;
    const sorted = [...heatmapData].sort((a, b) => b.mins - a.mins);
    const bestDay = sorted[0] || { date: 'N/A', mins: 0 };

    const playStoreLink = "https://play.google.com/store/apps/details?id=com.flys.trackprep";
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(playStoreLink)}`;

    const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          @page { margin: 20mm 10mm; }

          body { 
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; 
            color: #0f172a; 
            background: white;
            line-height: 1.6;
            margin: 0;
            padding-left: 70px; 
            padding-right: 40px;
          }

          /* --- DECORATED HEADER --- */
          .header-container {
            border-left: 10px solid #4338ca;
            padding-left: 25px;
            margin-bottom: 45px;
            margin-top: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .brand-name {
            font-size: 38px;
            font-weight: 900;
            color: #1e1b4b;
            letter-spacing: -2px;
            margin: 0;
          }
          .brand-tagline {
            font-size: 12px;
            font-weight: 800;
            color: #6366f1;
            text-transform: uppercase;
            letter-spacing: 4px;
            display: block;
          }

          /* --- PRO STATS GRID --- */
          .stats-grid {
            display: flex;
            gap: 15px;
            margin-bottom: 50px;
          }
          .stat-card {
            flex: 1;
            position: relative;
            background: #ffffff;
            padding: 22px 15px;
            border-radius: 16px;
            border: 1px solid #e2e8f0;
            text-align: center;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05);
            overflow: hidden;
          }
          .stat-card::before {
            content: "";
            position: absolute;
            top: 0; left: 0; right: 0; height: 5px;
          }
          .card-1::before { background: #6366f1; } 
          .card-2::before { background: #10b981; } 
          .card-3::before { background: #f59e0b; } 
          .card-4::before { background: #ec4899; }

          .stat-lbl { 
            font-size: 10px; 
            font-weight: 800; 
            color: #64748b; 
            text-transform: uppercase; 
            letter-spacing: 1px;
            margin-bottom: 10px;
          }
          .stat-val { 
            font-size: 19px; 
            font-weight: 900; 
            color: #1e1b4b;
          }
          .stat-sub {
            font-size: 9px;
            color: #94a3b8;
            margin-top: 5px;
            font-weight: 600;
          }

          /* --- DATA TABLE --- */
          table { width: 100%; border-collapse: separate; border-spacing: 0 8px; margin-bottom: 60px; }
          th { 
            text-align: left; 
            padding: 15px; 
            font-size: 11px; 
            color: #64748b; 
            text-transform: uppercase;
            letter-spacing: 1.5px;
            border-bottom: 2px solid #f1f5f9;
          }
          td { 
            padding: 15px; 
            background: #f8fafc;
            font-size: 14px; 
            color: #334155;
          }
          td:first-child { border-radius: 12px 0 0 12px; font-weight: 700; color: #1e293b; }
          td:last-child { border-radius: 0 12px 12px 0; }
          
          .time-col { font-weight: 900; color: #4338ca; font-size: 15px; }
          .session-dot {
            display: inline-block;
            width: 8px; height: 8px;
            background: #ec4899;
            border-radius: 50%;
            margin-right: 6px;
          }

          /* --- CALL TO ACTION --- */
          .cta-area {
            background: #f2f5f9;
            color: white;
            padding: 35px;
            border-radius: 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            page-break-inside: avoid;
          }
          .cta-text h3 { margin: 0; color: #0319e0; font-size: 22px; }
          .cta-text p { margin: 10px 0; font-size: 13px; color: #02408a; }

          /* --- FOOTER SIGNATURE --- */
          .footer-sig {
            margin-top: 30px;
            font-size: 12px;
            color: #002457;
            text-align: center;
            letter-spacing: 0.5px;
          }
          .footer-sig b { color: #4338ca; }
        </style>
      </head>
      <body>

        <div class="header-container">
          <div>
            <h1 class="brand-name">Track Prep</h1>
            <span class="brand-tagline">By Flys Learning</span>
          </div>
          <div style="text-align: right; color: #1e293b; font-size: 11px; font-weight: bold;">
            PERFORMANCE DATA<br/>
            ${new Date().toLocaleDateString('en-GB')}
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card card-1">
            <div class="stat-lbl">Focus Time</div>
            <div class="stat-val">${formatMinutes(totalMins)}</div>
            <div class="stat-sub">Total Investment</div>
          </div>
          <div class="stat-card card-2">
            <div class="stat-lbl">Daily Avg</div>
            <div class="stat-val">${formatMinutes(avgMins)}</div>
            <div class="stat-sub">Consistency Level</div>
          </div>
          <div class="stat-card card-3">
            <div class="stat-lbl">Best Day</div>
            <div class="stat-val" style="font-size: 14px;">${bestDay.date}</div>
            <div class="stat-sub">Peak Productivity</div>
          </div>
          <div class="stat-card card-4">
            <div class="stat-lbl">Activity</div>
            <div class="stat-val">${totalSessions} Sessions</div>
            <div class="stat-sub">Active Learning</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th width="40%">Date</th>
              <th width="35%">Study Time</th>
              <th width="25%">Sessions</th>
            </tr>
          </thead>
          <tbody>
            ${heatmapData.map(day => `
              <tr>
                <td>${day.date}</td>
                <td class="time-col">${formatMinutes(day.mins)}</td>
                <td>
                  <span class="session-dot"></span>
                  <span style="font-weight:700; color:#334155">${day.count} ${day.count === 1 ? 'Session' : 'Sessions'}</span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="cta-area">
          <div class="cta-text">
            <h3>Elevate Your Preparation</h3>
            <p>Get the full app for AI-powered feedback, customized <br/> mock tests, and deep subject-wise analytics.</p>
            <span style="font-size: 11px; color: #031bfa; font-weight: bold;">Scan to install on Play Store</span>
          </div>
          <div style="background: white; padding: 8px; border-radius: 12px;">
            <img src="${qrCodeUrl}" style="width: 80px; height: 80px; display: block;" />
          </div>
        </div>

      </body>
    </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    }
  } catch (error) {
    console.error("PDF Export Error:", error);
    Alert.alert("Error", "We could not generate the report at this time.");
  }
};
import { google } from "googleapis";

type Task = {
  startTime: string;
  endTime: string;
  category: string;
  content: string;
};

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

export async function appendToSheet(
  date: string,
  tasks: Task[],
  reflection: string
) {
  const auth = getAuth();
  const sheets = google.sheets({ version: "v4", auth });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;

  // タスク行を1行ずつ追加（最後の行に振り返りも追加）
  const rows = tasks.map((t, i) => [
    date,
    t.startTime,
    t.endTime,
    t.category,
    t.content,
    i === tasks.length - 1 ? reflection : "",
  ]);

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "Sheet1!A1",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: rows },
  });
}

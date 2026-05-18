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
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });
}

export async function addCalendarEvents(date: string, tasks: Task[]) {
  const auth = getAuth();
  const calendar = google.calendar({ version: "v3", auth });
  const calendarId = process.env.GOOGLE_CALENDAR_ID ?? "primary";

  // 全タスクを並列でカレンダーイベントとして登録
  await Promise.all(
    tasks.map((task) => {
      const start = `${date}T${task.startTime}:00`;
      const end = `${date}T${task.endTime}:00`;
      return calendar.events.insert({
        calendarId,
        requestBody: {
          summary: `[${task.category}] ${task.content}`,
          start: { dateTime: start, timeZone: "Asia/Tokyo" },
          end: { dateTime: end, timeZone: "Asia/Tokyo" },
        },
      });
    })
  );
}

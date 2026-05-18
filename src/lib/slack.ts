import { IncomingWebhook } from "@slack/webhook";

type Task = {
  startTime: string;
  endTime: string;
  category: string;
  content: string;
};

export async function postToSlack(
  date: string,
  tasks: Task[],
  reflection: string
) {
  const webhook = new IncomingWebhook(process.env.SLACK_WEBHOOK_URL!);

  // タスク一覧を整形
  const taskLines = tasks
    .map((t) => `• ${t.startTime}〜${t.endTime}  [${t.category}] ${t.content}`)
    .join("\n");

  const text = [
    `📋 *日報 ${date}*`,
    "",
    "*【本日のタスク】*",
    taskLines,
    "",
    "*【振り返り】*",
    reflection || "（なし）",
  ].join("\n");

  await webhook.send({ text });
}

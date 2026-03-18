import 'dotenv/config';
import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app    = express();
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json({ limit: '20mb' }));
app.use(express.static(join(__dirname, 'public')));

app.post('/api/analyze', async (req, res) => {
  const { pdfBase64, month, keyword } = req.body;
  if (!pdfBase64) return res.status(400).json({ error: 'PDFデータが必要です' });

  const kw = keyword || 'move';
  const monthLabel = (month || '').replace('-', '年').replace(/(\d+)$/, '$1月');

  const prompt = `このOutlookカレンダーPDF（${monthLabel}）を解析してください。

タスク：
1. カレンダー内の「${kw}」（大文字小文字を問わず）を含むイベントがある日付を全て抽出してください
2. 各日付のイベントタイトルや時刻情報も含めて報告してください
3. 同じ日に複数の該当イベントがある場合は1日としてカウントしてください

以下のJSONのみで返答してください（説明文・コードブロック不要）：
{
  "move_days": [
    {
      "date": "YYYY/MM/DD",
      "event_detail": "イベントの詳細（例: 7:30 move）",
      "confidence": "high|medium"
    }
  ],
  "total_count": 数値,
  "notes": "補足があれば"
}`;

  try {
    const message = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1500,
      messages: [{
        role: 'user',
        content: [
          { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } },
          { type: 'text', text: prompt }
        ]
      }]
    });

    const text   = message.content.map(c => c.text || '').join('');
    const clean  = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.json(parsed);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || '解析に失敗しました' });
  }
});

const PORT = process.env.PORT || 4567;
app.listen(PORT, () => {
  console.log(`✅ Move Expense App: http://localhost:${PORT}`);
});

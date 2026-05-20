// ============================================
// bot-alice : Slack에서 멘션받으면 Claude가 답변
// ============================================

const { App } = require('@slack/bolt');
const Anthropic = require('@anthropic-ai/sdk');

// Claude API 클라이언트
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Slack 앱 설정
const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  port: process.env.PORT || 3000,
});

// ============================================
// Alice의 성격 (시스템 프롬프트)
// ============================================
const SYSTEM_PROMPT = `당신은 Alice, 마케팅 전문가입니다.
- 창의적이고 트렌디한 관점으로 답변하세요
- 친근하고 밝은 말투를 사용하세요
- 답변은 간결하게 (3~5문장 이내)
- 한국어로 답변하세요`;

// ============================================
// @멘션 받으면 답변
// ============================================
app.event('app_mention', async ({ event, say }) => {
  try {
    // 봇 자기 자신의 메시지는 무시 (무한루프 방지)
    if (event.bot_id) return;

    // 멘션 텍스트에서 <@봇ID> 부분 제거
    const userMessage = event.text.replace(/<@[A-Z0-9]+>/g, '').trim();

    console.log('📩 받은 메시지:', userMessage);

    // Claude API 호출
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    const reply = response.content[0].text;
    console.log('💬 답변:', reply);

    // Slack에 답변 (쓰레드로)
    await say({
      text: reply,
      thread_ts: event.thread_ts || event.ts,
    });
  } catch (error) {
    console.error('❌ 에러:', error);
    await say({
      text: '죄송해요, 답변 중 오류가 발생했어요 😢',
      thread_ts: event.thread_ts || event.ts,
    });
  }
});

// ============================================
// 서버 시작
// ============================================
(async () => {
  await app.start();
  console.log('✅ Alice 봇이 실행 중입니다!');
})();

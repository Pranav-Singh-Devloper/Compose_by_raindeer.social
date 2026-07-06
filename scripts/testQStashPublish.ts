import './loadEnv';
import { schedulePublish } from '../lib/schedule/qstash';

async function main() {
  console.log('Testing QStash schedulePublish...');
  try {
    const msgId = await schedulePublish('test-post-id', new Date(Date.now() + 10 * 60 * 1000));
    console.log('SUCCESS, messageId:', msgId);
  } catch (err) {
    console.error('FAILED:', err);
  }
}

main();

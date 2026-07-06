import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const publishJSONMock = vi.fn();
const deleteMock = vi.fn();

vi.mock('@upstash/qstash', () => {
  return {
    Client: vi.fn().mockImplementation(() => ({
      publishJSON: publishJSONMock,
      messages: {
        delete: deleteMock,
      },
    })),
  };
});

import { schedulePublish, cancelSchedule } from '../../lib/schedule/qstash';

describe('QStash Integration Client', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv, QSTASH_TOKEN: 'test-token', APP_URL: 'http://testapp.com' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should schedule a publish job with correct headers and notBefore seconds', async () => {
    publishJSONMock.mockResolvedValueOnce({ messageId: 'msg_12345' });
    const postId = 'post_abc123';
    const at = new Date('2026-07-06T15:30:00Z');
    
    const messageId = await schedulePublish(postId, at);
    
    expect(messageId).toBe('msg_12345');
    expect(publishJSONMock).toHaveBeenCalledWith({
      url: 'http://testapp.com/api/jobs/publish',
      body: { postId },
      retries: 3,
      notBefore: Math.floor(at.getTime() / 1000),
    });
  });

  it('should cancel a scheduled job and succeed', async () => {
    deleteMock.mockResolvedValueOnce(undefined);
    await cancelSchedule('msg_12345');
    
    expect(deleteMock).toHaveBeenCalledWith({ id: 'msg_12345' });
  });

  it('should treat a 404 delete error as success', async () => {
    deleteMock.mockRejectedValueOnce({ status: 404, message: 'Not Found' });
    
    await expect(cancelSchedule('msg_notFound')).resolves.not.toThrow();
  });
});

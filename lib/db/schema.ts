import { pgTable, uuid, text, timestamp, boolean, jsonb, customType } from 'drizzle-orm/pg-core';

// Custom type for bytea (binary data)
export const bytea = customType<{ data: Buffer; driverData: unknown }>({
  dataType() {
    return 'bytea';
  },
  toDriver(value: Buffer): Buffer {
    return value;
  },
  fromDriver(value: unknown): Buffer {
    let buf: Buffer;
    if (Buffer.isBuffer(value)) {
      buf = value;
    } else if (typeof value === 'string') {
      if (value.startsWith('\\x')) {
        buf = Buffer.from(value.slice(2), 'hex');
      } else {
        buf = Buffer.from(value, 'hex');
      }
    } else if (value instanceof Uint8Array) {
      buf = Buffer.from(value);
    } else if (value instanceof ArrayBuffer) {
      buf = Buffer.from(value);
    } else {
      return Buffer.alloc(0);
    }

    // Check if it is a JSON-stringified Buffer object (starts with '{')
    if (buf.length > 0 && buf[0] === 0x7b) {
      try {
        const str = buf.toString('utf8');
        if (str.includes('"data":')) {
          const parsed = JSON.parse(str);
          if (parsed && Array.isArray(parsed.data)) {
            return Buffer.from(parsed.data);
          }
        }
      } catch {
        // Fall back to original buffer
      }
    }

    return buf;
  },
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  liSub: text('liSub').unique().notNull(),
  name: text('name'),
  avatarUrl: text('avatarUrl'),
  email: text('email'),
  tz: text('tz').notNull().default('UTC'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
});

export const linkedinConnections = pgTable('linkedinConnections', {
  userId: uuid('userId').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  personUrn: text('personUrn').notNull(),
  accessTokenEnc: bytea('accessTokenEnc').notNull(),
  refreshTokenEnc: bytea('refreshTokenEnc'),
  tokenExpiresAt: timestamp('tokenExpiresAt', { withTimezone: true }).notNull(),
  scopes: text('scopes').array().notNull(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }),
});

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('userId').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  bodyRaw: text('bodyRaw').notNull().default(''),
  bodyFormatted: text('bodyFormatted').notNull().default(''),
  firstComment: text('firstComment'),
  framework: text('framework'),
  geography: text('geography'),
  format: text('format'),
  niche: text('niche'),
  status: text('status').notNull().default('draft'), // draft | scheduled | publishing | published | failed
  scheduledAt: timestamp('scheduledAt', { withTimezone: true }),
  publishedAt: timestamp('publishedAt', { withTimezone: true }),
  liPostUrn: text('liPostUrn'),
  qstashMessageId: text('qstashMessageId'),
  failReason: text('failReason'),
  failDetail: text('failDetail'),
  commentFailed: boolean('commentFailed').default(false),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

export const styleProfiles = pgTable('styleProfiles', {
  userId: uuid('userId').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  samples: jsonb('samples').notNull(),
  derived: jsonb('derived'),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

export const auditLog = pgTable('auditLog', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('userId').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  action: text('action').notNull(),
  meta: jsonb('meta'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
});

export const remoteConfig = pgTable('remoteConfig', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});


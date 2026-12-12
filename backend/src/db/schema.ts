import {
    boolean,
    integer,
    pgTable,
    text,
    timestamp,
    uuid,
    varchar,
} from 'drizzle-orm/pg-core'

export const CHANNELS = ['EMAIL', 'SMS'] as const;
export type Channel = (typeof CHANNELS)[number];

export const NOTIFICATION_STATUSES = [
    'SCHEDULED',
    'PROCESSING',
    'RETRYING',
    'FALLBACK_PENDING',
    'DELIVERED',
    'FAILED',
    'CANCELLED'
] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];
export const PROVIDER_MODES = ['Healthy', 'Slow', 'FAIL_503'] as const;
export type ProviderMode = (typeof PROVIDER_MODES)[number];

export const ATTEMPT_STATUS = ['SUCCESS', 'FAILED'] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUS)[number];

export const notification = pgTable('notifications', {
    id: uuid('id').defaultRandom().primarykey(),
    recipient: varchar('recipient', { length: 255 }).notNull(),
    fallbackRecipient: varchar('fallback_recipient', { length: 255 }),
    message: text('message').notNUll(),
    primaryChannel: varchar('primary_channel', { length: 10 }).$type<Channel>().notNull(),
    fallbackChannel: varchar('fallback_channel', { length: 10 }).$type<Channel | null>(),
    activeChannel: varchar('active_channel', { length: 10 }).$type<Channel>().notNull(),
    status: varchar('status', { length: 24 })
        .$type<NotificationStatus>()
        .notNull()
        .default('SCHEDULED'),
    scheduledFor: timestamp('scheduled_for', { withTimezone: true }).notNull().defaultNow(),
    delaySeconds: integer('delay_seconds').notNull().default(0),
    maxAttemptsPerchannel: integer('max_attempts_per_channel').notNull().default(2),
    attemptCount: integer('attempt_count').notNull().default(0),
    scheduleVersion: integer('schedule_version').notNull().default(1),
    bullmqJobId: varchar('bullmq_job_id', { length: 128 }),
    fallbackTriggered: boolean('fallback_triggered').notNull().default(false),
    deliveredChannel: varchar('delivered_channel', { lenght: 10 }).$type<Channel | null>(),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
});

export const deliveryAttempts = pgTable('delivery_attempts', {
    id: uuid('id').defaultRandom().primaryKey(),
    notificationId: uuid('notification_id').notNull().references(() => notification.id, { onDelete: 'cascade' }),
    channel: varchar('channel', { length: 10 }).$type<Channel>().notNull(),
    isFallback: boolean('is_fallback').notNull().default(false),
    attemptNumber: integer('attempt_number').notNull(),
    channelAttemptNumber: integer('channel_attempt_number').notNull(),
    providerMode: varchar('provider_mode', { length: 16 }).$type<ProviderMode>().notNull(),
    status: varchar('status', { length: 16 }).$type<AttemptStatus>().notNull(),
    latencyMs: integer('latency_ms').notNull(),
    httpStatus: integer('http_status'),
    errorMessage: text('error_message'),
    idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull().defaultNow(),
});

export type NotificationRow = typeof notification.$inferSelect;
export type NewNotificationRow = typeof notification.$inferInsert;
export type DeliveryAttemptRow = typeof deliveryAttempts.$inferSelect;
export type NewDeliveryAttemptRow = typeof deliveryAttempts.$inferInsert;

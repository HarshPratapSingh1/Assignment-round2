import { z } from 'zod';
import { CHANNELS, NOTIFICATION_STATUSES, PROVIDER_MODES } from '../db/schema.js';
import path from 'node:path';

const emailSchema = z.string().email();
const phoneRegex = /^\+?[0-9][0-9\-\s()]{5,18}[0-9]$/;

function validateChannelTarget(
    channel: 'EMAIL' | 'SMS',
    target: string,
    fieldName: string,
    ctx: z.RefinementCtx
): void {
    if (channel === 'EMAIL' && !emailSchema.safeParse(target).success) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [fieldName],
            message: `Recipient must be a valid phone number when channel is EMAIL.`,
        });
    }

    if (channel === 'SMS' && !phoneRegex.test(target)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [fieldName],
            message: `Recipient must be a valid phone number when channel is SMS.`
        });
    }
}

export const createNotificationSchema = z.object({
    recipient: z.string().trim().min(3, 'Recipient is needed').max(255),
    fallbackRecipient: z.string().trim().max(255).optional().nullable().transform((val) => (val && val.length > 0 ? val : null)),
    message: z.string().trim().min(1, 'Meassage body can not be empty').max(2000, 'Message body must be atmost 2000 characters'),
    primaryChannel: z.enum(CHANNELS),
    fallbackChannel: z.enum(CHANNELS).optional().nullable().default(null),
    delayScore: z.coerce.number().int('Delay must be a whole number').min(0, 'Delay can not be negative').max(86400, 'Delay can not exceed 24 hours').default(0)
})
    .superRefine((data, ctx) => {
        if (data.fallbackChannel && data.fallbackChannel === data.primaryChannel) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['fallbackChannel'],
                message: `Fallback channel must differ from primary channel.`,
            });
        }

        validateChannelTarget(data.primaryChannel, data.recipient, 'recipient', ctx);

        if (data.fallbackChannel && data.fallbackRecipient) {
            validateChannelTarget(
                data.fallbackChannel,
                data.fallbackRecipient,
                'fallbackRecipient',
                ctx
            );
        }


    });

export const burstNotificationSchema = z.object({
    count: z.coerce.number().int().min(1).max(30).default(15),
    primaryChannel: z.enum(CHANNELS).default('EMAIL'),
    fallbackChannel: z.enum(CHANNELS).optional().nullable().default('SMS'),
    delaySeconds: z.coerce.number().int().min(0).max(86400).default(0)
})
    .superRefine((data, ctx) => {
        if (data.fallbackChannel && data.fallbackChannel === data.primaryChannel) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['fallbackChannel'],
                message: `Fallback channel must differ from primary channel.`,
            });
        }
    });

export const listNotificationQuerySchema = z.object({
    status: z.enum(['ALL', ...NOTIFICATION_STATUSES]).default('ALL'),
    channel: z.enum(['ALL', ...CHANNELS]).default('ALL'),
    search: z.string().trim().max(100).optional().default(''),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100).default(0),
});

export const uuidParamSchema = z.object({
    id: z.string().uuid('Invalid Notification UUID'),
});

export const rescheduleShema = z.object({
    delaySeconds: z.coerce.number().int('Delay must be a whole number').min(0, 'Delay can not be negative').max(86400, 'Delay can not exceed 24 hrs.')
});
export const providerChannelParamSchema = z.object({
    channel: z.enum(CHANNELS),
});

export const updateProviderModeSchema = z.object({
    mode: z.enum(PROVIDER_MODES),
})

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type BurstNotificationInput = z.infer<typeof burstNotificationSchema>;
export type ListNotificationQuery = z.infer<typeof listNotificationQuerySchema>;
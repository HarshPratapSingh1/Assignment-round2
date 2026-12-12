CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS notifications (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient                   VARCHAR(255) NOT NULL,
    fallback_recipient          VARCHAR(255) NULL,
    message                     TEXT NOT NULL,


    primary_channel             VARCHAR(10) NOT NULL
                                    CHECK (primary_channel IN ('EMAIL','SMS')),

    fallback_channel            VARCHAR(10) NULL
                                    CHECK (
                                        fallback_channel IS NULL
                                        OR (fallback_channel IN ('EMAIL','SMS') AND fallback_channel <> primary_channel)
                                    ),

    active_channel              VARCHAR(10) NOT NULL
                                    CHECK (active_channel IN ('EMAIL','SMS')),

    
    status                      VARCHAR(25) NOT NULL DEFAULT 'SCHEDULED'
                                    CHECK (
                                        status IN(
                                            'SCHEDULED',
                                            'PROCESSING',
                                            'RETRYING',
                                            'FALLBACK_PENDING',
                                            'DELIVERED',
                                            'FAILED',
                                            'CANCELLED'
                                        )
                                    ),

    scheduled_for               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    delay_seconds               INTEGER NOT NULL DEFAULT 0 CHECK(delay_seconds >=0),


    max_attempts_per_channel    INTEGER NOT NULL DEFAULT 2 CHECK (max_attempts_per_channel >=1),
    attemps_count               INTEGER NOT NULL DEFAULT 0 CHECK (attemps_count >= 0),
    scheduled_version           INTEGER NOT NULL DEFAULT 1 CHECK (scheduled_version >= 1),
    bullmq_job_id               VARCHAR(128) NULL,
    fallback_trigerred          BOOLEAN NOT NULL DEFAULT FALSE,

    delivered_channel           VARCHAR(10) null CHECK (delivered_channel IS NULL OR delivered_channel IN ('EMAIL','SMS')),
    last_error                  TEXT NULL,


    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    delivered_at                TIMESTAMPTZ NULL,
    cancelled_at                TIMESTAMPTZ NULL,
);

CREATE TABLE IF NOT EXISTS delivery_attempts (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel                     VARCHAR(10) NOT NULL CHECK (channel IN ('EMAIL', 'SMS')),
    is_fallback                 BOOLEAN NOT NULL DEFAULT FALSE,
    attempt
)
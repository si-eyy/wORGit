package edu.bsu.worgit.repository;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The "worgit.storage" block of application.yml. url: the Supabase project URL (https://REF.supabase.co).
 * serviceKey: a secret key (sb_secret_...) or the legacy service_role key; server-side only, never in the app or
 * in git. bucket: a PUBLIC bucket (the database keeps only the public URL).
 */
@ConfigurationProperties(prefix = "worgit.storage")
public record StorageProperties(String url, String serviceKey, String bucket) {}

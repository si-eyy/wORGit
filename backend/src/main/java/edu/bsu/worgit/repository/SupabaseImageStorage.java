package edu.bsu.worgit.repository;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import edu.bsu.worgit.domain.Messages;
import edu.bsu.worgit.exception.StorageUnavailableException;
import edu.bsu.worgit.service.ImageStorage;

/**
 * Supabase Storage over its REST API (POST /storage/v1/object/{bucket}/{path}). The key always goes in the
 * apikey header; a legacy service_role key (a JWT) also goes in Authorization, a new sb_secret_ key does not.
 */
@Component
public class SupabaseImageStorage implements ImageStorage {

    private static final Logger log = LoggerFactory.getLogger(SupabaseImageStorage.class);

    private final String base;
    private final String key;
    private final String bucket;
    private final HttpClient http;

    public SupabaseImageStorage(StorageProperties props) {
        this.base = trimSlash(props == null ? null : props.url());
        this.key = props == null || props.serviceKey() == null ? "" : props.serviceKey().strip();
        this.bucket = props == null || props.bucket() == null || props.bucket().isBlank()
                ? "org-media" : props.bucket().strip();
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    }

    @Override
    public boolean isConfigured() {
        return !base.isEmpty() && !key.isEmpty();
    }

    @Override
    public String upload(String path, byte[] content, String contentType) {
        if (!isConfigured()) {
            throw new StorageUnavailableException(Messages.STORAGE_NOT_SET_UP);
        }
        HttpRequest request = authorized(HttpRequest.newBuilder(URI.create(base + "/storage/v1/object/" + bucket + "/" + path)))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", contentType)
                .header("Cache-Control", "max-age=31536000")
                .POST(HttpRequest.BodyPublishers.ofByteArray(content))
                .build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                // the body names the cause (bucket not found, invalid key, ...); it is logged, not shown
                log.error("Storage upload refused: HTTP {} {}", response.statusCode(), response.body());
                throw new StorageUnavailableException(Messages.STORAGE_FAILED);
            }
        } catch (IOException e) {
            throw new StorageUnavailableException(Messages.STORAGE_FAILED, e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new StorageUnavailableException(Messages.STORAGE_FAILED, e);
        }
        return publicPrefix() + path;
    }

    @Override
    public void deleteByUrl(String publicUrl) {
        if (!isConfigured() || publicUrl == null || !publicUrl.startsWith(publicPrefix())) {
            return;
        }
        String path = publicUrl.substring(publicPrefix().length());
        HttpRequest request = authorized(HttpRequest.newBuilder(URI.create(base + "/storage/v1/object/" + bucket + "/" + path)))
                .timeout(Duration.ofSeconds(15))
                .DELETE()
                .build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                log.warn("Old picture not deleted from storage: HTTP {} {}", response.statusCode(), path);
            }
        } catch (IOException e) {
            log.warn("Old picture not deleted from storage: {}", path, e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /** https://REF.supabase.co/storage/v1/object/public/{bucket}/ */
    String publicPrefix() {
        return base + "/storage/v1/object/public/" + bucket + "/";
    }

    private HttpRequest.Builder authorized(HttpRequest.Builder builder) {
        builder.header("apikey", key);
        if (key.startsWith("eyJ")) {   // legacy JWT key
            builder.header("Authorization", "Bearer " + key);
        }
        return builder;
    }

    private static String trimSlash(String url) {
        if (url == null) {
            return "";
        }
        String u = url.strip();
        while (u.endsWith("/")) {
            u = u.substring(0, u.length() - 1);
        }
        return u;
    }
}

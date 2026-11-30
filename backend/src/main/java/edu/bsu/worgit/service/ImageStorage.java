package edu.bsu.worgit.service;

/**
 * Where organization pictures are kept (Supabase Storage in production). The database stores only the public
 * URL (spec section 1). Implementations never expose the storage key to the app.
 */
public interface ImageStorage {

    /** False when the project URL or key is missing: uploads are refused with a clear message. */
    boolean isConfigured();

    /**
     * Stores the bytes under path (for example "orgs/{orgId}/logo-{random}.png") and returns the public URL.
     * Throws StorageUnavailableException when the storage refuses or cannot be reached.
     */
    String upload(String path, byte[] content, String contentType);

    /** Best effort: removes a file this storage made earlier, given its public URL. Other URLs are ignored. */
    void deleteByUrl(String publicUrl);
}

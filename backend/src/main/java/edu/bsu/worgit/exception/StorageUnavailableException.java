package edu.bsu.worgit.exception;

/**
 * Supabase Storage is not set up (no project URL or key) or did not accept the file (503). The app shows the
 * message next to the upload control; the organization keeps its previous picture.
 */
public class StorageUnavailableException extends ApiException {
    public StorageUnavailableException(String message) {
        super(message);
    }

    public StorageUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

    @Override
    public int httpStatus() {
        return 503;
    }

    @Override
    public String code() {
        return "STORAGE_UNAVAILABLE";
    }
}

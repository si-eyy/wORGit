package edu.bsu.worgit.domain;

/** The two pictures of an organization profile (AD-03). The column is fixed per slot, never built from input. */
public enum ImageSlot {
    LOGO("logo_url", "logo"),
    COVER("cover_photo_url", "cover");

    private final String column;
    private final String fileStem;

    ImageSlot(String column, String fileStem) {
        this.column = column;
        this.fileStem = fileStem;
    }

    public String column() {
        return column;
    }

    /** "logo" or "cover": the start of the stored file name and the path segment of the endpoint. */
    public String fileStem() {
        return fileStem;
    }

    /** "logo" -> LOGO, "cover" -> COVER; null for anything else. */
    public static ImageSlot fromPath(String segment) {
        for (ImageSlot s : values()) {
            if (s.fileStem.equals(segment)) {
                return s;
            }
        }
        return null;
    }
}

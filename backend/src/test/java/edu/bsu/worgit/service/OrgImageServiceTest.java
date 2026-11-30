package edu.bsu.worgit.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import edu.bsu.worgit.domain.AuthenticatedUser;
import edu.bsu.worgit.domain.ImageSlot;
import edu.bsu.worgit.domain.Messages;
import edu.bsu.worgit.domain.Role;
import edu.bsu.worgit.exception.ForbiddenException;
import edu.bsu.worgit.exception.InvalidInputException;
import edu.bsu.worgit.exception.NotFoundException;
import edu.bsu.worgit.exception.StorageUnavailableException;
import edu.bsu.worgit.support.FakeWorld;

class OrgImageServiceTest {

    private static final String PREFIX = "https://ref.supabase.co/storage/v1/object/public/org-media/";

    /** Records what was stored and deleted; refuses like the real one when asked to. */
    static final class FakeStorage implements ImageStorage {
        boolean configured = true;
        boolean refuse = false;
        final List<String> uploaded = new ArrayList<>();
        final List<String> contentTypes = new ArrayList<>();
        final List<String> deleted = new ArrayList<>();

        @Override
        public boolean isConfigured() {
            return configured;
        }

        @Override
        public String upload(String path, byte[] content, String contentType) {
            if (refuse) {
                throw new StorageUnavailableException(Messages.STORAGE_FAILED);
            }
            uploaded.add(path);
            contentTypes.add(contentType);
            return PREFIX + path;
        }

        @Override
        public void deleteByUrl(String publicUrl) {
            deleted.add(publicUrl);
        }
    }

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16};
    private static final byte[] WEBP = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' '};
    private static final byte[] GIF = {'G', 'I', 'F', '8', '9', 'a', 0, 0};

    private FakeWorld w;
    private FakeStorage storage;
    private OrgImageService svc;
    private UUID guild;
    private UUID media;
    private AuthenticatedUser charles;
    private AuthenticatedUser frenzy;
    private AuthenticatedUser adviser;
    private AuthenticatedUser andrea;

    @BeforeEach
    void setUp() {
        w = new FakeWorld();
        guild = w.addOrg("Web Developers Guild", "Technology", false, "0");
        media = w.addOrg("Campus Media Network", "Communication", true, "0");
        charles = w.addStaff("ADM-002", Role.SYSTEM_ADMINISTRATOR);
        frenzy = w.addStaff("ADM-001", Role.ORGANIZATION_FACILITATOR, media);
        adviser = w.addStaff("ADM-003", Role.FACULTY_ADVISER, media);
        andrea = w.addStudent("25-09041", "Andrea Valenzuela");
        storage = new FakeStorage();
        svc = new OrgImageService(w, storage);
    }

    private String logo(UUID org) {
        return w.findOrganization(org).orElseThrow().logoUrl();
    }

    private String cover(UUID org) {
        return w.findOrganization(org).orElseThrow().coverPhotoUrl();
    }

    @Test
    void aPngLogoIsStoredAndOnlyItsUrlIsSaved() {
        Views.OrgImage r = svc.upload(charles, guild, ImageSlot.LOGO, PNG);
        assertThat(r.slot()).isEqualTo("logo");
        assertThat(r.url()).startsWith(PREFIX + "orgs/" + guild + "/logo-");
        assertThat(r.url().endsWith(".png")).isTrue();
        assertThat(logo(guild)).isEqualTo(r.url());
        assertThat(cover(guild)).isNull();
        assertThat(storage.contentTypes).containsExactly("image/png");
    }

    @Test
    void jpegAndWebpAreAcceptedWithTheirOwnType() {
        Views.OrgImage cover = svc.upload(charles, guild, ImageSlot.COVER, JPEG);
        assertThat(cover.url().endsWith(".jpg")).isTrue();
        assertThat(cover(guild)).isEqualTo(cover.url());
        svc.upload(charles, guild, ImageSlot.LOGO, WEBP);
        assertThat(storage.contentTypes).containsExactly("image/jpeg", "image/webp");
    }

    @Test
    void theTypeIsReadFromTheBytesNotTheName() {
        assertThatThrownBy(() -> svc.upload(charles, guild, ImageSlot.LOGO, GIF))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage(Messages.IMAGE_TYPE);
        assertThat(storage.uploaded).isEmpty();
        assertThat(logo(guild)).isNull();
    }

    @Test
    void emptyAndTooLargeFilesAreRefusedBeforeStoring() {
        assertThatThrownBy(() -> svc.upload(charles, guild, ImageSlot.LOGO, new byte[0]))
                .hasMessage(Messages.IMAGE_REQUIRED);
        byte[] big = new byte[(int) OrgImageService.MAX_BYTES + 1];
        System.arraycopy(PNG, 0, big, 0, PNG.length);
        assertThatThrownBy(() -> svc.upload(charles, guild, ImageSlot.COVER, big))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage(Messages.IMAGE_TOO_LARGE);
        byte[] exact = new byte[(int) OrgImageService.MAX_BYTES];
        System.arraycopy(PNG, 0, exact, 0, PNG.length);
        svc.upload(charles, guild, ImageSlot.COVER, exact);   // exactly 2 MB is fine
        assertThat(storage.uploaded).hasSize(1);
    }

    @Test
    void replacingAPictureRemovesTheOldFile() {
        String first = svc.upload(charles, guild, ImageSlot.LOGO, PNG).url();
        String second = svc.upload(charles, guild, ImageSlot.LOGO, PNG).url();
        assertThat(second).isNotEqualTo(first);
        assertThat(logo(guild)).isEqualTo(second);
        assertThat(storage.deleted).containsExactly(first);
    }

    @Test
    void facilitatorsUploadForTheirOwnOrganizationsOnly() {
        svc.upload(frenzy, media, ImageSlot.COVER, JPEG);
        assertThat(cover(media)).isNotNull();
        assertThatThrownBy(() -> svc.upload(frenzy, guild, ImageSlot.COVER, JPEG))
                .isInstanceOf(ForbiddenException.class);
        assertThat(cover(guild)).isNull();
    }

    @Test
    void advisersAndStudentsCannotUpload() {
        assertThatThrownBy(() -> svc.upload(adviser, media, ImageSlot.LOGO, PNG))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> svc.upload(andrea, media, ImageSlot.LOGO, PNG))
                .isInstanceOf(ForbiddenException.class);
        assertThat(storage.uploaded).isEmpty();
    }

    @Test
    void anUnknownOrganizationIsNotFound() {
        assertThatThrownBy(() -> svc.upload(charles, UUID.randomUUID(), ImageSlot.LOGO, PNG))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void withoutStorageSetUpNothingChanges() {
        storage.configured = false;
        assertThatThrownBy(() -> svc.upload(charles, guild, ImageSlot.LOGO, PNG))
                .isInstanceOf(StorageUnavailableException.class)
                .hasMessage(Messages.STORAGE_NOT_SET_UP);
        assertThat(logo(guild)).isNull();
    }

    @Test
    void aRefusedUploadKeepsThePreviousPicture() {
        String first = svc.upload(charles, guild, ImageSlot.LOGO, PNG).url();
        storage.refuse = true;
        assertThatThrownBy(() -> svc.upload(charles, guild, ImageSlot.LOGO, PNG))
                .isInstanceOf(StorageUnavailableException.class)
                .hasMessage(Messages.STORAGE_FAILED);
        assertThat(logo(guild)).isEqualTo(first);
        assertThat(storage.deleted).isEmpty();
    }

    @Test
    void aDatabaseFailureRemovesTheNewFileAndKeepsTheOld() {
        String first = svc.upload(charles, guild, ImageSlot.LOGO, PNG).url();
        w.failNextImageUpdate = new IllegalStateException("database down");
        assertThatThrownBy(() -> svc.upload(charles, guild, ImageSlot.LOGO, PNG))
                .isInstanceOf(IllegalStateException.class);
        assertThat(logo(guild)).isEqualTo(first);
        assertThat(storage.deleted).hasSize(1);
        assertThat(storage.deleted.get(0)).isNotEqualTo(first);
    }

    @Test
    void slotsMapToTheirPathSegments() {
        assertThat(ImageSlot.fromPath("logo")).isEqualTo(ImageSlot.LOGO);
        assertThat(ImageSlot.fromPath("cover")).isEqualTo(ImageSlot.COVER);
        assertThat(ImageSlot.fromPath("logo_url")).isNull();
    }
}
